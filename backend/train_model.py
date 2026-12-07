import os
import glob
import joblib
import numpy as np
import pandas as pd
from scipy.signal import butter, filtfilt
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

WINDOW_SEC = 15
TARGET_HZ = 20

def resample_to_20hz(acc_df, gyro_df):
    df = pd.merge_asof(
        acc_df.sort_values('seconds_elapsed'),
        gyro_df.sort_values('seconds_elapsed'),
        on='seconds_elapsed',
        suffixes=('_acc', '_gyro'),
        direction='nearest'
    )
    df['time_bin'] = (df['seconds_elapsed'] * TARGET_HZ).astype(int)
    resampled = df.groupby('time_bin')[
        ['x_acc', 'y_acc', 'z_acc', 'x_gyro', 'y_gyro', 'z_gyro']
    ].mean().reset_index(drop=True)
    return resampled

def extract_features(window_df):
    features = {}
    cols = ['x_acc', 'y_acc', 'z_acc', 'x_gyro', 'y_gyro', 'z_gyro']
    
    for col in cols:
        series = window_df[col].values
        features[f'{col}_mean'] = np.mean(series)
        features[f'{col}_std'] = np.std(series)
        features[f'{col}_max'] = np.max(series)
        features[f'{col}_min'] = np.min(series)
        features[f'{col}_rms'] = np.sqrt(np.mean(series**2))
        features[f'{col}_iqr'] = np.percentile(series, 75) - np.percentile(series, 25)
        
    acc_mag = np.sqrt(window_df['x_acc']**2 + window_df['y_acc']**2 + window_df['z_acc']**2)
    gyro_mag = np.sqrt(window_df['x_gyro']**2 + window_df['y_gyro']**2 + window_df['z_gyro']**2)
    
    features['acc_mag_mean'] = np.mean(acc_mag)
    features['acc_mag_std'] = np.std(acc_mag)
    features['gyro_mag_mean'] = np.mean(gyro_mag)
    features['gyro_mag_std'] = np.std(gyro_mag)
    
    return features

def generate_synthetic_anomalies(normal_windows):
    X_syn, y_syn = [], []
    for win in normal_windows:
        tired = win.copy()
        for c in ['x_acc', 'y_acc', 'z_acc', 'x_gyro', 'y_gyro', 'z_gyro']:
            tired[c] = tired[c] * np.random.uniform(0.55, 0.75) + np.random.normal(0, 0.05, len(tired))
        X_syn.append(extract_features(tired))
        y_syn.append('Lelah')
        
        drunk = win.copy()
        t = np.linspace(0, 4 * np.pi, len(drunk))
        sway = np.sin(t) * np.random.uniform(1.5, 2.8)
        drunk['x_acc'] = drunk['x_acc'] + sway + np.random.normal(0, 0.6, len(drunk))
        drunk['z_gyro'] = drunk['z_gyro'] + (sway * 0.8) + np.random.normal(0, 0.5, len(drunk))
        drunk['y_gyro'] = drunk['y_gyro'] + np.random.normal(0, 0.7, len(drunk))
        X_syn.append(extract_features(drunk))
        y_syn.append('Mabuk')
        
    return X_syn, y_syn

def main():
    X_data, y_data = [], []
    normal_windows = []
    window_size = WINDOW_SEC * TARGET_HZ

    acc_df = pd.read_csv('dataset/normal/Accelerometer.csv')
    gyro_df = pd.read_csv('dataset/normal/Gyroscope.csv')
    clean_df = resample_to_20hz(acc_df, gyro_df)

    for start in range(0, len(clean_df) - window_size, window_size // 2):
        win = clean_df.iloc[start:start + window_size]
        normal_windows.append(win)
        X_data.append(extract_features(win))
        y_data.append('Normal')

    X_syn, y_syn = generate_synthetic_anomalies(normal_windows)
    X_data.extend(X_syn)
    y_data.extend(y_syn)

    df_features = pd.DataFrame(X_data)
    X_train, X_test, y_train, y_test = train_test_split(
        df_features, y_data, test_size=0.2, random_state=42, stratify=y_data
    )

    model = RandomForestClassifier(n_estimators=150, max_depth=10, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    print(classification_report(y_test, y_pred))

    joblib.dump({
        'model': model,
        'feature_names': list(df_features.columns)
    }, 'gait_model.pkl')
    print("Model berhasil disimpan ke gait_model.pkl")

if __name__ == '__main__':
    main()