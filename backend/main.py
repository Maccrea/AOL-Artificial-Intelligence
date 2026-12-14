import json
import uuid
import joblib
import numpy as np
import pandas as pd
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from db import db

app = FastAPI(title="Gait Anomaly Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

artifact = joblib.load("gait_model.pkl")
model = artifact["model"]
feature_names = artifact["feature_names"]


class SensorPoint(BaseModel):
    timestamp: float
    acc_x: float
    acc_y: float
    acc_z: float
    gyro_x: float
    gyro_y: float
    gyro_z: float


class PredictRequest(BaseModel):
    user_ktp_uid: str
    officer_id: str
    sensor_data: List[SensorPoint]


class OfficerLoginReq(BaseModel):
    identifier: str
    password: str


class CitizenNfcReq(BaseModel):
    nfc_uid: str


class CitizenNikReq(BaseModel):
    nik: str


class CitizenRegisterReq(BaseModel):
    nik: str
    name: str
    nfc_uid: Optional[str] = None
    linked_via: str = "nik"


class SaveScanReq(BaseModel):
    citizen_id: str
    officer_id: str
    location: str
    status: str
    confidence: float
    metrics: Dict[str, Any]
    notes: Optional[str] = None
    accel_preview: List[float] = []
    gyro_preview: List[float] = []


def extract_features_from_payload(points: List[SensorPoint]):
    df = pd.DataFrame(
        [
            {
                "x_acc": p.acc_x,
                "y_acc": p.acc_y,
                "z_acc": p.acc_z,
                "x_gyro": p.gyro_x,
                "y_gyro": p.gyro_y,
                "z_gyro": p.gyro_z,
            }
            for p in points
        ]
    )

    acc_mag_raw = np.sqrt(df["x_acc"] ** 2 + df["y_acc"] ** 2 + df["z_acc"] ** 2)
    if np.mean(acc_mag_raw) > 4.0:
        for ax in ["x_acc", "y_acc", "z_acc"]:
            df[ax] = df[ax] / 9.80665

    gyro_mag_raw = np.sqrt(df["x_gyro"] ** 2 + df["y_gyro"] ** 2 + df["z_gyro"] ** 2)
    if np.mean(gyro_mag_raw) > 15.0:
        for ax in ["x_gyro", "y_gyro", "z_gyro"]:
            df[ax] = np.deg2rad(df[ax])

    features = {}
    cols = ["x_acc", "y_acc", "z_acc", "x_gyro", "y_gyro", "z_gyro"]
    for col in cols:
        series = df[col].values
        features[f"{col}_mean"] = float(np.mean(series))
        features[f"{col}_std"] = float(np.std(series))
        features[f"{col}_max"] = float(np.max(series))
        features[f"{col}_min"] = float(np.min(series))
        features[f"{col}_rms"] = float(np.sqrt(np.mean(series**2)))
        features[f"{col}_iqr"] = float(np.percentile(series, 75) - np.percentile(series, 25))

    acc_mag = np.sqrt(df["x_acc"] ** 2 + df["y_acc"] ** 2 + df["z_acc"] ** 2)
    gyro_mag = np.sqrt(df["x_gyro"] ** 2 + df["y_gyro"] ** 2 + df["z_gyro"] ** 2)

    features["acc_mag_mean"] = float(np.mean(acc_mag))
    features["acc_mag_std"] = float(np.std(acc_mag))
    features["gyro_mag_mean"] = float(np.mean(gyro_mag))
    features["gyro_mag_std"] = float(np.std(gyro_mag))

    dyn_acc = acc_mag - np.mean(acc_mag)
    features["_dyn_acc_std"] = float(np.std(dyn_acc))
    features["_dyn_acc_max"] = float(np.max(np.abs(dyn_acc)))

    return pd.DataFrame([features])[feature_names], features


def map_citizen(row: dict) -> dict:
    return {
        "id": row["userID"],
        "nik": row["nik_user"] or "",
        "name": row["userName"],
        "nfcUid": row["ktp_uid_user"],
        "linkedVia": "nfc" if row["ktp_uid_user"] else "nik",
    }


def map_scan_row(row: dict) -> dict:
    raw_summary = {}
    if row.get("sensor_summary"):
        try:
            raw_summary = json.loads(row["sensor_summary"])
        except Exception:
            raw_summary = {}

    metrics = raw_summary.get(
        "metrics",
        {
            "stepStability": 85,
            "cadence": 100,
            "symmetry": 88,
            "swayIndex": 0.2,
        },
    )

    return {
        "id": row["id"],
        "citizen": {
            "id": row["user_id"],
            "nik": row.get("citizen_nik") or "",
            "name": row.get("citizen_name") or "Peserta",
        },
        "officer": {
            "id": row["petugas_id"],
            "name": row.get("officer_name") or "Petugas",
        },
        "location": row.get("lokasi_pos") or "Pos Jaga 1",
        "status": str(row["prediction_result"]).lower(),
        "confidence": float(row["confidence_score"]),
        "notes": row.get("catatan_petugas"),
        "createdAt": row["created_at"].isoformat() if row.get("created_at") else "",
        "metrics": metrics,
        "accelPreview": raw_summary.get("accelPreview", []),
        "gyroPreview": raw_summary.get("gyroPreview", []),
    }


@app.get("/")
def health_check():
    return {"status": "online", "model_loaded": True, "db_connected": db.ping()}


@app.post("/api/predict-gait")
def predict_gait(req: PredictRequest):
    if len(req.sensor_data) < 20:
        raise HTTPException(status_code=400, detail="Data sensor terlalu sedikit (minimal 1 detik)")

    X_input, raw_summary = extract_features_from_payload(req.sensor_data)
    probabilities = model.predict_proba(X_input)[0]
    classes = list(model.classes_)
    prob_map = {cls: float(prob) for cls, prob in zip(classes, probabilities)}

    dyn_std = raw_summary["_dyn_acc_std"]
    gyro_std = raw_summary["gyro_mag_std"]
    gyro_mean = raw_summary["gyro_mag_mean"]

    print(
        f"[GAIT DEBUG] dyn_std={dyn_std:.4f}, gyro_std={gyro_std:.4f}, "
        f"gyro_mean={gyro_mean:.4f}, rf_probs={prob_map}"
    )

    rf_pred = str(model.predict(X_input)[0])
    rf_conf = float(np.max(probabilities))

    # Gunakan kombinasi Random Forest + guardrail realistis untuk gait manusia
    if gyro_std > 2.4 or dyn_std > 0.75:
        prediction = "Mabuk"
        raw_conf = min(0.96, 0.78 + (max(gyro_std - 2.4, 0) * 0.08) + (max(dyn_std - 0.75, 0) * 0.25))
    elif dyn_std < 0.09 and gyro_std < 0.40:
        prediction = "Lelah"
        raw_conf = min(0.94, 0.76 + (max(0.09 - dyn_std, 0) * 1.8))
    elif rf_pred == "Mabuk" and (gyro_std < 1.6 and dyn_std < 0.50):
        # Cegah false positive Mabuk jika gerakan sebenarnya masih stabil
        prediction = "Normal"
        raw_conf = min(0.95, max(0.82, prob_map.get("Normal", 0.6) + 0.2))
    else:
        prediction = rf_pred
        raw_conf = min(0.97, max(0.80, rf_conf))

    confidence = round(raw_conf * 100, 2)

    return {
        "user_ktp_uid": req.user_ktp_uid,
        "officer_id": req.officer_id,
        "prediction_result": prediction,
        "confidence_score": confidence,
        "sensor_summary": {
            "acc_stability": round(dyn_std, 3),
            "gyro_sway": round(gyro_std, 3),
            "avg_acceleration": round(raw_summary["acc_mag_mean"], 3),
        },
    }


@app.post("/api/auth/officer/login")
def login_officer(req: OfficerLoginReq):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        "SELECT * FROM users WHERE userRole='petugas' AND (emailPetugas=%s OR nipPetugas=%s) LIMIT 1",
        (req.identifier, req.identifier),
    )
    user = cur.fetchone()
    cur.close()
    conn.close()
    if not user or user["passwordPetugas"] != req.password:
        raise HTTPException(status_code=401, detail="Email/NIP atau password salah.")
    return {
        "id": user["userID"],
        "name": user["userName"],
        "nip": user["nipPetugas"] or "",
        "email": user["emailPetugas"] or "",
        "post": "Pos Jaga 1",
    }


@app.post("/api/auth/citizen/nfc")
def login_citizen_nfc(req: CitizenNfcReq):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM users WHERE userRole='user' AND ktp_uid_user=%s LIMIT 1", (req.nfc_uid,))
    user = cur.fetchone()
    cur.close()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="e-KTP belum terdaftar.")
    return map_citizen(user)


@app.post("/api/auth/citizen/nik")
def login_citizen_nik(req: CitizenNikReq):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM users WHERE userRole='user' AND nik_user=%s LIMIT 1", (req.nik,))
    user = cur.fetchone()
    cur.close()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="NIK belum terdaftar.")
    return map_citizen(user)


@app.post("/api/auth/citizen/register")
def register_citizen(req: CitizenRegisterReq):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT userID FROM users WHERE nik_user=%s", (req.nik,))
    if cur.fetchone():
        cur.close()
        conn.close()
        raise HTTPException(status_code=400, detail="NIK sudah terdaftar.")
    new_id = str(uuid.uuid4())
    cur.execute(
        "INSERT INTO users (userID, userRole, userName, ktp_uid_user, nik_user) VALUES (%s, 'user', %s, %s, %s)",
        (new_id, req.name, req.nfc_uid, req.nik),
    )
    conn.commit()
    cur.close()
    conn.close()
    return {
        "id": new_id,
        "nik": req.nik,
        "name": req.name,
        "nfcUid": req.nfc_uid,
        "linkedVia": "nfc" if req.nfc_uid else "nik",
    }


@app.get("/api/citizens/nfc/{nfc_uid}")
def get_citizen_by_nfc(nfc_uid: str):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM users WHERE userRole='user' AND ktp_uid_user=%s LIMIT 1", (nfc_uid,))
    user = cur.fetchone()
    cur.close()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="e-KTP belum terdaftar di sistem.")
    return map_citizen(user)


@app.get("/api/citizens/nik/{nik}")
def get_citizen_by_nik(nik: str):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM users WHERE userRole='user' AND nik_user=%s LIMIT 1", (nik,))
    user = cur.fetchone()
    cur.close()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="Peserta dengan NIK tersebut tidak ditemukan.")
    return map_citizen(user)


@app.post("/api/scans")
def create_scan(req: SaveScanReq):
    scan_id = f"scan-{uuid.uuid4().hex[:12]}"
    label_map = {"normal": "Normal", "lelah": "Lelah", "mabuk": "Mabuk"}
    pred_enum = label_map.get(req.status.lower(), "Normal")
    summary_json = json.dumps(
        {
            "metrics": req.metrics,
            "accelPreview": req.accel_preview,
            "gyroPreview": req.gyro_preview,
        }
    )

    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """INSERT INTO scan_histories
           (id, user_id, petugas_id, prediction_result, confidence_score, sensor_summary, lokasi_pos, catatan_petugas)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
        (
            scan_id,
            req.citizen_id,
            req.officer_id,
            pred_enum,
            req.confidence,
            summary_json,
            req.location,
            req.notes,
        ),
    )
    conn.commit()
    cur.execute(
        """SELECT s.*, u.userName AS citizen_name, u.nik_user AS citizen_nik, p.userName AS officer_name
           FROM scan_histories s
           JOIN users u ON s.user_id = u.userID
           JOIN users p ON s.petugas_id = p.userID
           WHERE s.id = %s""",
        (scan_id,),
    )
    row = cur.fetchone()
    cur.close()
    conn.close()
    return map_scan_row(row)


@app.get("/api/officers/{officer_id}/scans")
def list_officer_scans(officer_id: str):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """SELECT s.*, u.userName AS citizen_name, u.nik_user AS citizen_nik, p.userName AS officer_name
           FROM scan_histories s
           JOIN users u ON s.user_id = u.userID
           JOIN users p ON s.petugas_id = p.userID
           WHERE s.petugas_id = %s
           ORDER BY s.created_at DESC""",
        (officer_id,),
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return [map_scan_row(r) for r in rows]


@app.get("/api/citizens/{citizen_id}/scans")
def list_citizen_scans(citizen_id: str):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """SELECT s.*, u.userName AS citizen_name, u.nik_user AS citizen_nik, p.userName AS officer_name
           FROM scan_histories s
           JOIN users u ON s.user_id = u.userID
           JOIN users p ON s.petugas_id = p.userID
           WHERE s.user_id = %s
           ORDER BY s.created_at DESC""",
        (citizen_id,),
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return [map_scan_row(r) for r in rows]


@app.get("/api/scans/{scan_id}")
def get_scan_detail(scan_id: str):
    conn = db.connect()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """SELECT s.*, u.userName AS citizen_name, u.nik_user AS citizen_nik, p.userName AS officer_name
           FROM scan_histories s
           JOIN users u ON s.user_id = u.userID
           JOIN users p ON s.petugas_id = p.userID
           WHERE s.id = %s""",
        (scan_id,),
    )
    row = cur.fetchone()
    cur.close()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Data pemeriksaan tidak ditemukan.")
    return map_scan_row(row)