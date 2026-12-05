/**
 * DATA DUMMY untuk UI slicing.
 * Tidak dipakai lagi setelah branch api-fetch menyambungkan Supabase & FastAPI.
 */

import type { Citizen, GaitMetrics, Officer, ScanHistory, ScanStatus } from '@/types';

export const DEMO_PASSWORD = 'demo1234';

export const officers: Officer[] = [
  {
    id: 'off-001',
    name: 'Andi Saputra',
    nip: '198705122010011001',
    email: 'petugas@demo.id',
    post: 'Pos Tol Cikampek KM 57',
  },
  {
    id: 'off-002',
    name: 'Rina Marlina',
    nip: '199103042015022002',
    email: 'rina@demo.id',
    post: 'Terminal Pulo Gebang',
  },
];

export const citizens: Citizen[] = [
  { id: 'cit-001', nik: '3171012345670001', name: 'Budi Santoso', nfcUid: '04A23F1B9C5D80', linkedVia: 'nfc' },
  { id: 'cit-002', nik: '3273014509980002', name: 'Siti Rahmawati', nfcUid: '04B7710C2A4E81', linkedVia: 'nfc' },
  { id: 'cit-003', nik: '3578021203950003', name: 'Dimas Prasetyo', linkedVia: 'nik' },
  { id: 'cit-004', nik: '3201011507880004', name: 'Rudi Hartono', nfcUid: '04C1923D7B1F82', linkedVia: 'nfc' },
  { id: 'cit-005', nik: '3374026208000005', name: 'Ayu Lestari', linkedVia: 'nik' },
];

/** Gelombang pseudo-acak yang stabil (pakai seed) untuk grafik ringkas. */
export function wave(seed: number, amplitude = 1, points = 40) {
  return Array.from({ length: points }, (_, i) => {
    const base = Math.sin(i * 0.55 + seed) * amplitude;
    const jitter = Math.sin(i * 2.3 + seed * 7) * amplitude * 0.35;
    return Number((1 + base + jitter).toFixed(3));
  });
}

const METRICS_BY_STATUS: Record<ScanStatus, GaitMetrics> = {
  normal: { stepStability: 91, cadence: 108, symmetry: 94, swayIndex: 0.12 },
  lelah: { stepStability: 68, cadence: 86, symmetry: 81, swayIndex: 0.34 },
  mabuk: { stepStability: 41, cadence: 74, symmetry: 58, swayIndex: 0.71 },
};

const AMPLITUDE_BY_STATUS: Record<ScanStatus, number> = { normal: 0.4, lelah: 0.65, mabuk: 1 };

export function metricsFor(status: ScanStatus, seed = 0): GaitMetrics {
  const m = METRICS_BY_STATUS[status];
  const d = Math.round(Math.sin(seed) * 4);
  return {
    stepStability: m.stepStability + d,
    cadence: m.cadence + d,
    symmetry: m.symmetry - d,
    swayIndex: Number((m.swayIndex + d / 100).toFixed(2)),
  };
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

type Seed = [citizenIdx: number, officerIdx: number, status: ScanStatus, confidence: number, hours: number, notes?: string];

const seeds: Seed[] = [
  [0, 0, 'normal', 0.94, 0.5],
  [1, 0, 'lelah', 0.81, 1.5, 'Peserta mengaku kurang tidur, disarankan istirahat 30 menit.'],
  [3, 0, 'mabuk', 0.88, 3, 'Tercium bau alkohol. Diteruskan ke pemeriksaan lanjutan.'],
  [2, 0, 'normal', 0.97, 5],
  [4, 0, 'normal', 0.9, 26],
  [0, 1, 'lelah', 0.76, 30, 'Perjalanan malam lebih dari 6 jam.'],
  [1, 0, 'normal', 0.92, 50],
  [3, 0, 'lelah', 0.7, 74],
  [0, 0, 'normal', 0.95, 120],
  [2, 1, 'normal', 0.89, 170],
  [4, 0, 'mabuk', 0.83, 220, 'Langkah sempoyongan, peserta diamankan sementara.'],
  [0, 1, 'normal', 0.96, 400],
  [1, 0, 'normal', 0.93, 560],
  [3, 0, 'normal', 0.91, 800],
];

export const scanHistories: ScanHistory[] = seeds.map(([ci, oi, status, confidence, hours, notes], i) => {
  const citizen = citizens[ci];
  const officer = officers[oi];
  return {
    id: `scan-${String(i + 1).padStart(3, '0')}`,
    citizen: { id: citizen.id, nik: citizen.nik, name: citizen.name },
    officer: { id: officer.id, name: officer.name },
    location: officer.post,
    status,
    confidence,
    notes,
    createdAt: hoursAgo(hours),
    metrics: metricsFor(status, i),
    accelPreview: wave(i, AMPLITUDE_BY_STATUS[status]),
    gyroPreview: wave(i + 3, AMPLITUDE_BY_STATUS[status] * 1.4),
  };
});
