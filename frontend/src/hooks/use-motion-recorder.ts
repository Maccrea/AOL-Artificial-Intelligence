import { DeviceMotion } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { MotionSample } from '@/types';

type RecorderStatus = 'idle' | 'recording' | 'done';

export function useMotionRecorder({ durationMs = 15_000, intervalMs = 50 } = {}) {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [samples, setSamples] = useState<MotionSample[]>([]);
  const [liveMagnitude, setLiveMagnitude] = useState(0);

  const startedAt = useRef(0);
  const latestAccel = useRef({ x: 0, y: 0, z: 0 });
  const latestGyro = useRef({ x: 0, y: 0, z: 0 });
  const receivedRealSensor = useRef(false);

  useEffect(() => {
    if (status !== 'recording') {
      setLiveMagnitude(0);
      return;
    }

    let cancelled = false;
    let sub: { remove: () => void } | null = null;
    let timerId: ReturnType<typeof setInterval> | null = null;

    receivedRealSensor.current = false;
    startedAt.current = Date.now();

    async function setupSensors() {
      try {
        const available = await DeviceMotion.isAvailableAsync();
        if (cancelled) return;

        if (available && Platform.OS !== 'web') {
          await DeviceMotion.requestPermissionsAsync();
        }
        if (cancelled || !available) return;

        DeviceMotion.setUpdateInterval(intervalMs);
        sub = DeviceMotion.addListener((data) => {
          receivedRealSensor.current = true;
          const acc = data.acceleration ?? data.accelerationIncludingGravity;
          const rot = data.rotationRate;

          if (acc) {
            latestAccel.current = {
              x: acc.x ?? 0,
              y: acc.y ?? 0,
              z: acc.z ?? 0,
            };
          }
          if (rot) {
            const toRad = Math.PI / 180;
            latestGyro.current = {
              x: (rot.alpha ?? 0) * toRad,
              y: (rot.beta ?? 0) * toRad,
              z: (rot.gamma ?? 0) * toRad,
            };
          }
        });
      } catch {
        // Fallback otomatis ke simulasi jika berjalan di web/emulator tanpa sensor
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

      const mag = Math.hypot(nextSample.ax, nextSample.ay, nextSample.az);
      setLiveMagnitude(Number(Math.min(mag, 6).toFixed(2)));
      setSamples((prev) => [...prev, nextSample]);

      if (elapsed >= durationMs) {
        setStatus('done');
      }
    }, intervalMs);

    return () => {
      cancelled = true;
      if (timerId) clearInterval(timerId);
      sub?.remove();
    };
  }, [status, durationMs, intervalMs]);

  const elapsedMs = Math.min(samples.length ? samples[samples.length - 1].t * 1000 : 0, durationMs);

  return {
    status,
    samples,
    elapsedMs,
    progress: elapsedMs / durationMs,
    liveMagnitude,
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

const STEP_HZ = 1.85;
const noise = (scale: number) => (Math.random() - 0.5) * scale;

function mockSample(t: number): MotionSample {
  const w = 2 * Math.PI * STEP_HZ * t;
  return {
    t,
    ax: 0.45 * Math.sin(w) + noise(0.18),
    ay: 1.35 * Math.abs(Math.sin(w)) + noise(0.22),
    az: 0.35 * Math.cos(w) + noise(0.18),
    gx: 1.05 * Math.sin(w + 0.6) + noise(0.28),
    gy: 0.55 * Math.cos(2 * w) + noise(0.22),
    gz: 0.38 * Math.sin(w - 0.4) + noise(0.18),
  };
}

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