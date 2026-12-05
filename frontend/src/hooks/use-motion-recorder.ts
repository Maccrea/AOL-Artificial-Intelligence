import { Accelerometer, Gyroscope } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { MotionSample } from '@/types';

type RecorderStatus = 'idle' | 'recording' | 'done';

/**
 * 🔧 GANTI (TANYA MACREA):
 * Expo Accelerometer membaca satuan `g` (saat diam nilai gravitasi ~1.0).
 * - Kalau model AI Macrea dilatih pakai satuan `g` -> biarkan `1`
 * - Kalau model AI Macrea dilatih pakai satuan `m/s²` (saat diam ~9.81) -> ubah jadi `9.80665`
 */
const ACCEL_SCALE = 1;

/**
 * Perekam accelerometer + gyroscope menggunakan `expo-sensors`.
 * - Di HP (Expo Go): membaca sensor fisik Accelerometer & Gyroscope secara real-time.
 * - Di laptop/web (tidak ada sensor fisik): otomatis fallback ke gelombang simulasi supaya UI tetap bisa dites.
 */
export function useMotionRecorder({ durationMs = 15_000, intervalMs = 50 } = {}) {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [samples, setSamples] = useState<MotionSample[]>([]);
  const startedAt = useRef(0);
  const latestAccel = useRef({ x: 0, y: 0, z: 0 });
  const latestGyro = useRef({ x: 0, y: 0, z: 0 });
  const receivedRealSensor = useRef(false);

  useEffect(() => {
    if (status !== 'recording') return;

    let cancelled = false;
    let accelSub: { remove: () => void } | null = null;
    let gyroSub: { remove: () => void } | null = null;
    let timerId: ReturnType<typeof setInterval> | null = null;

    receivedRealSensor.current = false;
    startedAt.current = Date.now();

    async function setupSensors() {
      try {
        // Di web laptop biasanya sensor fisik tidak tersedia; di HP Android/iOS tersedia.
        const accelAvailable = await Accelerometer.isAvailableAsync();
        const gyroAvailable = await Gyroscope.isAvailableAsync();

        if (cancelled) return;

        if (accelAvailable && Platform.OS !== 'web') {
          await Accelerometer.requestPermissionsAsync();
        }
        if (gyroAvailable && Platform.OS !== 'web') {
          await Gyroscope.requestPermissionsAsync();
        }

        if (cancelled) return;

        if (accelAvailable) {
          Accelerometer.setUpdateInterval(intervalMs);
          accelSub = Accelerometer.addListener((data) => {
            receivedRealSensor.current = true;
            latestAccel.current = {
              x: data.x * ACCEL_SCALE,
              y: data.y * ACCEL_SCALE,
              z: data.z * ACCEL_SCALE,
            };
          });
        }

        if (gyroAvailable) {
          Gyroscope.setUpdateInterval(intervalMs);
          gyroSub = Gyroscope.addListener((data) => {
            receivedRealSensor.current = true;
            latestGyro.current = {
              x: data.x,
              y: data.y,
              z: data.z,
            };
          });
        }
      } catch {
        // Jika izin ditolak / perangkat tidak mendukung sensor, tetap lanjut pakai fallback simulasi.
      }
    }

    setupSensors();

    timerId = setInterval(() => {
      const elapsed = Date.now() - startedAt.current;
      const t = Number((elapsed / 1000).toFixed(3));

      const nextSample: MotionSample = receivedRealSensor.current
        ? {
            t,
            ax: Number(latestAccel.current.x.toFixed(4)),
            ay: Number(latestAccel.current.y.toFixed(4)),
            az: Number(latestAccel.current.z.toFixed(4)),
            gx: Number(latestGyro.current.x.toFixed(4)),
            gy: Number(latestGyro.current.y.toFixed(4)),
            gz: Number(latestGyro.current.z.toFixed(4)),
          }
        : mockSample(t);

      setSamples((prev) => [...prev, nextSample]);

      if (elapsed >= durationMs) {
        setStatus('done');
      }
    }, intervalMs);

    return () => {
      cancelled = true;
      if (timerId) clearInterval(timerId);
      accelSub?.remove();
      gyroSub?.remove();
    };
  }, [status, durationMs, intervalMs]);

  const elapsedMs = Math.min(samples.length ? samples[samples.length - 1].t * 1000 : 0, durationMs);

  return {
    status,
    samples,
    elapsedMs,
    progress: elapsedMs / durationMs,
    start: () => {
      setSamples([]);
      setStatus('recording');
    },
    reset: () => {
      setSamples([]);
      setStatus('idle');
    },
  };
}

const STEP_HZ = 1.8;
const noise = (scale: number) => (Math.random() - 0.5) * scale;

function mockSample(t: number): MotionSample {
  const w = 2 * Math.PI * STEP_HZ * t;
  return {
    t,
    ax: 0.35 * Math.sin(w) + noise(0.15),
    ay: 1 + 0.55 * Math.sin(2 * w) + noise(0.2),
    az: 0.25 * Math.cos(w) + noise(0.15),
    gx: 1.1 * Math.sin(w + 0.6) + noise(0.3),
    gy: 0.6 * Math.cos(2 * w) + noise(0.25),
    gz: 0.4 * Math.sin(w - 0.4) + noise(0.2),
  };
}

/** Ringkas ribuan sampel jadi ~points titik magnitudo untuk disimpan sebagai preview grafik. */
export function summarize(samples: MotionSample[], kind: 'accel' | 'gyro', points = 40) {
  if (samples.length === 0) return [];
  const bucket = Math.max(1, Math.floor(samples.length / points));
  const out: number[] = [];
  for (let i = 0; i < samples.length && out.length < points; i += bucket) {
    const s = samples[i];
    const mag =
      kind === 'accel'
        ? Math.hypot(s.ax, s.ay, s.az)
        : Math.hypot(s.gx, s.gy, s.gz);
    out.push(Number(mag.toFixed(3)));
  }
  return out;
}
