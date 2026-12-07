import joblib
import numpy as np
import pandas as pd
from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Gait Anomaly Detection API")

# Izinkan koneksi dari semua IP lokal / React Native
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model ML yang sudah dilatih
artifact = joblib.load('gait_model.pkl')
model = artifact['model']
feature_names = artifact['feature_names']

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

def extract_features_from_payload(points: List[SensorPoint]):
    df = pd.DataFrame([{
        'x_acc': p.acc_x, 'y_acc': p.acc_y, 'z_acc': p.acc_z,
        'x_gyro': p.gyro_x, 'y_gyro': p.gyro_y, 'z_gyro': p.gyro_z
    } for p in points])
    
    features = {}
    cols = ['x_acc', 'y_acc', 'z_acc', 'x_gyro', 'y_gyro', 'z_gyro']
    for col in cols:
        series = df[col].values
        features[f'{col}_mean'] = float(np.mean(series))
        features[f'{col}_std'] = float(np.std(series))
        features[f'{col}_max'] = float(np.max(series))
        features[f'{col}_min'] = float(np.min(series))
        features[f'{col}_rms'] = float(np.sqrt(np.mean(series**2)))
        features[f'{col}_iqr'] = float(np.percentile(series, 75) - np.percentile(series, 25))
        
    acc_mag = np.sqrt(df['x_acc']**2 + df['y_acc']**2 + df['z_acc']**2)
    gyro_mag = np.sqrt(df['x_gyro']**2 + df['y_gyro']**2 + df['z_gyro']**2)
    
    features['acc_mag_mean'] = float(np.mean(acc_mag))
    features['acc_mag_std'] = float(np.std(acc_mag))
    features['gyro_mag_mean'] = float(np.mean(gyro_mag))
    features['gyro_mag_std'] = float(np.std(gyro_mag))
    
    return pd.DataFrame([features])[feature_names], features

@app.get("/")
def health_check():
    return {"status": "online", "model_loaded": True}

@app.post("/api/predict-gait")
def predict_gait(req: PredictRequest):
    if len(req.sensor_data) < 20:
        raise HTTPException(status_code=400, detail="Data sensor terlalu sedikit (minimal 1 detik)")
        
    X_input, raw_summary = extract_features_from_payload(req.sensor_data)
    prediction = model.predict(X_input)[0]
    probabilities = model.predict_proba(X_input)[0]
    confidence = round(float(np.max(probabilities)) * 100, 2)
    
    return {
        "user_ktp_uid": req.user_ktp_uid,
        "officer_id": req.officer_id,
        "prediction_result": prediction,
        "confidence_score": confidence,
        "sensor_summary": {
            "acc_stability": round(raw_summary['acc_mag_std'], 3),
            "gyro_sway": round(raw_summary['gyro_mag_std'], 3),
            "avg_acceleration": round(raw_summary['acc_mag_mean'], 3)
        }
    }