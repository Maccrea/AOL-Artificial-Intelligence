import os
import glob
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

WINDOW_SEC = 15
TARGET_HZ = 20
STEP_SEC = 3  # Sliding window setiap 3 detik agar sampel latih lebih banyak


def resample_to_20hz(acc_df, gyro_df):
    df = pd.merge_asof(
        acc_df.sort_values("seconds_elapsed"),
        gyro_df.sort_values("seconds_elapsed"),
        on="seconds_elapsed",
        suffixes=("_acc", "_gyro"),
        direction="nearest",
    )
    df["time_bin"] = (df["seconds_elapsed"] * TARGET_HZ).astype(int)
    resampled = (
        df.groupby("time_bin")[["x_acc", "y_acc", "z_acc", "x_gyro", "y_gyro", "z_gyro"]]
        .mean()
        .reset_index(drop=True)
    )
    return resampled


def extract_features(window_df):
    features = {}
    cols = ["x_acc", "y_acc", "z_acc", "x_gyro", "y_gyro", "z_gyro"]

    for col in cols:
        series = window_df[col].values
        features[f"{col}_mean"] = float(np.mean(series))
        features[f"{col}_std"] = float(np.std(series))
        features[f"{col}_max"] = float(np.max(series))
        features[f"{col}_min"] = float(np.min(series))
        features[f"{col}_rms"] = float(np.sqrt(np.mean(series**2)))
        features[f"{col}_iqr"] = float(np.percentile(series, 75) - np.percentile(series, 25))

    acc_mag = np.sqrt(
        window_df["x_acc"] ** 2 + window_df["y_acc"] ** 2 + window_df["z_acc"] ** 2
    )
    gyro_mag = np.sqrt(
        window_df["x_gyro"] ** 2 + window_df["y_gyro"] ** 2 + window_df["z_gyro"] ** 2
    )

    features["acc_mag_mean"] = float(np.mean(acc_mag))
    features["acc_mag_std"] = float(np.std(acc_mag))
    features["gyro_mag_mean"] = float(np.mean(gyro_mag))
    features["gyro_mag_std"] = float(np.std(gyro_mag))

    return features


def load_class_windows(folder_candidates, window_size, step_size):
    windows = []
    for folder in folder_candidates:
        if not os.path.isdir(folder):
            continue

        # Cari pasangan TotalAcceleration.csv (atau Accelerometer.csv) & Gyroscope.csv
        acc_files = glob.glob(os.path.join(folder, "**", "TotalAcceleration.csv"), recursive=True)
        if not acc_files:
            acc_files = glob.glob(os.path.join(folder, "**", "Accelerometer.csv"), recursive=True)

        for acc_path in acc_files:
            base_dir = os.path.dirname(acc_path)
            gyro_path = os.path.join(base_dir, "Gyroscope.csv")
            if not os.path.exists(gyro_path):
                continue

            acc_df = pd.read_csv(acc_path)
            gyro_df = pd.read_csv(gyro_path)
            clean_df = resample_to_20hz(acc_df, gyro_df)

            # Konversi jika rekaman Sensor Logger dalam m/s^2 ke satuan G (expo-sensors Android pakai G)
            acc_mag_check = np.mean(
                np.sqrt(clean_df["x_acc"] ** 2 + clean_df["y_acc"] ** 2 + clean_df["z_acc"] ** 2)
            )
            if acc_mag_check > 4.0:
                for ax in ["x_acc", "y_acc", "z_acc"]:
                    clean_df[ax] = clean_df[ax] / 9.80665

            if len(clean_df) < window_size:
                windows.append(clean_df)
            else:
                for start in range(0, len(clean_df) - window_size + 1, step_size):
                    windows.append(clean_df.iloc[start : start + window_size])

    return windows


def main():
    X_data, y_data = [], []
    window_size = WINDOW_SEC * TARGET_HZ
    step_size = STEP_SEC * TARGET_HZ

    class_folders = {
        "Normal": ["dataset/normal"],
        "Lelah": ["dataset/lelah", "dataset/cape"],
        "Mabuk": ["dataset/mabuk"],
    }

    for label, folders in class_folders.items():
        windows = load_class_windows(folders, window_size, step_size)
        print(f"Kelas '{label}': ditemukan {len(windows)} window dari {folders}")
        for win in windows:
            X_data.append(extract_features(win))
            y_data.append(label)

            # Augmentasi ringan (variasi noise & rotasi orientasi saku/tangan) agar generalisasi kuat
            for _ in range(3):
                aug = win.copy()
                scale = np.random.uniform(0.92, 1.08)
                for col in ["x_acc", "y_acc", "z_acc", "x_gyro", "y_gyro", "z_gyro"]:
                    aug[col] = aug[col] * scale + np.random.normal(0, 0.02, len(aug))
                X_data.append(extract_features(aug))
                y_data.append(label)

    if len(set(y_data)) < 2:
        raise RuntimeError(
            "Minimal harus ada 2 kelas dataset di folder dataset/normal, dataset/lelah (atau cape), dan dataset/mabuk!"
        )

    df_features = pd.DataFrame(X_data)
    X_train, X_test, y_train, y_test = train_test_split(
        df_features, y_data, test_size=0.2, random_state=42, stratify=y_data
    )

    model = RandomForestClassifier(n_estimators=200, max_depth=12, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    print("\n=== Evaluasi Model Baru ===")
    print(classification_report(y_test, y_pred))

    joblib.dump(
        {"model": model, "feature_names": list(df_features.columns)},
        "gait_model.pkl",
    )
    print("Model berhasil diperbarui ke gait_model.pkl!")


if __name__ == "__main__":
    main()