import { useEffect, useRef, useState } from 'react';

import type { MotionSample } from '@/types';

type RecorderStatus = 'idle' | 'recording' | 'done';

/**
 * Perekam accelerometer + gyroscope — MASIH SIMULASI (gelombang orang berjalan).
 * TODO: ganti `mockSample` dengan `expo-sensors` (Accelerometer & Gyroscope,
 * setUpdateInterval(intervalMs)). Bentuk `MotionSample` tetap sama.
 */
export function useMotionRecorder({ durationMs = 15_000, intervalMs = 50 } = {}) {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [samples, setSamples] = useState<MotionSample[]>([]);
  const startedAt = useRef(0);

  useEffect(() => {
    if (status !== 'recording') return;
    startedAt.current = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - startedAt.current;
      setSamples((prev) => [...prev, mockSample(elapsed / 1000)]);
      if (elapsed >= durationMs) setStatus('done');
    }, intervalMs);
    return () => clearInterval(id);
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
