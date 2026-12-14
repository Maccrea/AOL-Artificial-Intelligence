import {
  citizens,
  DEMO_PASSWORD,
  metricsFor,
  officers,
  scanHistories,
} from '@/services/mock-data';
import type {
  AnalysisResult,
  Citizen,
  GaitMetrics,
  MotionRecording,
  Officer,
  ScanHistory,
  ScanStatus,
} from '@/types';
import { daysAgo } from '@/utils/format';

export class ApiError extends Error {}

const AI_BASE_URL = (process.env.EXPO_PUBLIC_AI_URL ?? 'http://10.41.53.120:8000').replace(
  /\/+$/,
  ''
);
const DB_BASE_URL = (process.env.EXPO_PUBLIC_DB_URL ?? 'http://10.41.53.120:8000').replace(
  /\/+$/,
  ''
);

const USE_MOCK_AI = (process.env.EXPO_PUBLIC_USE_MOCK_AI ?? 'false').toLowerCase() === 'true';
const USE_MOCK_DB = (process.env.EXPO_PUBLIC_USE_MOCK_DB ?? 'true').toLowerCase() === 'true';

const REQUEST_TIMEOUT_MS = 15_000;

const ENDPOINTS = {
  predictGait: '/api/predict-gait',
  loginOfficer: '/api/auth/officer/login',
  loginCitizenNfc: '/api/auth/citizen/nfc',
  loginCitizenNik: '/api/auth/citizen/nik',
  registerCitizen: '/api/auth/citizen/register',
  citizenByNfc: (nfcUid: string) => `/api/citizens/nfc/${encodeURIComponent(nfcUid)}`,
  citizenByNik: (nik: string) => `/api/citizens/nik/${encodeURIComponent(nik)}`,
  scans: '/api/scans',
  officerScans: (officerId: string) => `/api/officers/${encodeURIComponent(officerId)}/scans`,
  citizenScans: (citizenId: string) => `/api/citizens/${encodeURIComponent(citizenId)}/scans`,
  scanById: (id: string) => `/api/scans/${encodeURIComponent(id)}`,
};

const delay = (ms = 600) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function requestJson<T>(
  baseUrl: string,
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {}
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const rawText = await response.text();
    let data: Record<string, unknown> | unknown = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = rawText;
      }
    }

    if (!response.ok) {
      const detail =
        typeof data === 'object' && data !== null && 'detail' in data
          ? JSON.stringify((data as { detail: unknown }).detail)
          : typeof data === 'object' && data !== null && 'message' in data
            ? String((data as { message: unknown }).message)
            : rawText || `HTTP ${response.status}`;

      if (response.status === 422) {
        throw new ApiError(`Format JSON ke server belum cocok (422): ${detail}`);
      }
      if (response.status === 401 || response.status === 403) {
        throw new ApiError(detail || 'Akses ditolak / kredensial salah.');
      }
      if (response.status === 404) {
        throw new ApiError(detail || `Data atau endpoint ${path} tidak ditemukan (404).`);
      }
      throw new ApiError(`Server mengembalikan error (${response.status}): ${detail}`);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('Server terlalu lama merespons (timeout 15 detik). Coba lagi.');
    }
    throw new ApiError(
      `Gagal terhubung ke server (${baseUrl}). Pastikan laptop server sedang running, satu Wi-Fi, dan CORS sudah aktif.`
    );
  } finally {
    clearTimeout(timeout);
  }
}

function buildPredictPayload(
  recording: MotionRecording,
  ktpUid = '04:00:00:00:00:00',
  officerId = 'off-001'
) {
  return {
    user_ktp_uid: ktpUid,
    officer_id: officerId,
    sensor_data: recording.samples.map((s) => ({
      timestamp: s.t,
      acc_x: s.ax,
      acc_y: s.ay,
      acc_z: s.az,
      gyro_x: s.gx,
      gyro_y: s.gy,
      gyro_z: s.gz,
    })),
  };
}

function normalizeScanStatus(raw: unknown): ScanStatus {
  const text = String(raw ?? '')
    .trim()
    .toLowerCase();

  if (['mabuk', 'drunk', 'intoxicated', '2'].includes(text)) return 'mabuk';
  if (['lelah', 'capek', 'tired', 'fatigue', '1'].includes(text)) return 'lelah';
  if (['normal', 'jalan biasa', 'jalan_biasa', 'biasa', '0'].includes(text)) return 'normal';

  throw new ApiError(`Label prediksi AI tidak dikenali: "${String(raw)}"`);
}

function parsePredictResponse(
  raw: Record<string, unknown>,
  sampleCount: number
): AnalysisResult {
  const rawStatus = raw.prediction_result ?? raw.status ?? raw.prediction ?? raw.label;
  const status = normalizeScanStatus(rawStatus);

  const rawConf = Number(raw.confidence_score ?? raw.confidence ?? 85);
  const normalizedConf = rawConf > 1 ? rawConf / 100 : rawConf;
  const confidence = Number(Math.max(0, Math.min(1, normalizedConf)).toFixed(2));

  const summary = raw.sensor_summary as
    | { acc_stability?: number; gyro_sway?: number; avg_acceleration?: number }
    | undefined;

  const fallback = metricsFor(status, sampleCount);
  const accStd = Number(summary?.acc_stability ?? 0.2);
  const gyroStd = Number(summary?.gyro_sway ?? 0.15);

  const metrics: GaitMetrics = {
    stepStability: summary
      ? Math.max(25, Math.min(99, Math.round(100 - accStd * 22)))
      : fallback.stepStability,
    cadence: fallback.cadence,
    symmetry: summary
      ? Math.max(30, Math.min(99, Math.round(100 - gyroStd * 25)))
      : fallback.symmetry,
    swayIndex: summary
      ? Number(Math.max(0.05, Math.min(0.95, gyroStd * 0.45)).toFixed(2))
      : fallback.swayIndex,
  };

  return { status, confidence, metrics };
}

export async function loginOfficer(identifier: string, password: string): Promise<Officer> {
  if (USE_MOCK_DB) {
    await delay(800);
    const id = identifier.trim().toLowerCase();
    const officer = officers.find((o) => o.email === id || o.nip === id);
    if (!officer || password !== DEMO_PASSWORD) {
      throw new ApiError('Email/NIP atau password salah.');
    }
    return officer;
  }

  return requestJson<Officer>(DB_BASE_URL, ENDPOINTS.loginOfficer, {
    method: 'POST',
    body: { identifier: identifier.trim(), password },
  });
}

export async function loginCitizenByNfc(nfcUid: string): Promise<Citizen> {
  if (USE_MOCK_DB) {
    await delay();
    const citizen = citizens.find((c) => c.nfcUid === nfcUid);
    if (!citizen) throw new ApiError('e-KTP belum terdaftar. Silakan daftar terlebih dahulu.');
    return citizen;
  }

  return requestJson<Citizen>(DB_BASE_URL, ENDPOINTS.loginCitizenNfc, {
    method: 'POST',
    body: { nfc_uid: nfcUid },
  });
}

export async function loginCitizenByNik(nik: string): Promise<Citizen> {
  if (USE_MOCK_DB) {
    await delay();
    const citizen = citizens.find((c) => c.nik === nik);
    if (!citizen) throw new ApiError('NIK belum terdaftar. Silakan daftar terlebih dahulu.');
    return citizen;
  }

  return requestJson<Citizen>(DB_BASE_URL, ENDPOINTS.loginCitizenNik, {
    method: 'POST',
    body: { nik: nik.trim() },
  });
}

export async function registerCitizen(input: {
  nik: string;
  name: string;
  nfcUid?: string;
}): Promise<Citizen> {
  if (USE_MOCK_DB) {
    await delay(900);
    if (citizens.some((c) => c.nik === input.nik)) {
      throw new ApiError('NIK sudah terdaftar. Silakan masuk.');
    }
    const citizen: Citizen = {
      id: `cit-${Date.now()}`,
      nik: input.nik,
      name: input.name.trim(),
      nfcUid: input.nfcUid,
      linkedVia: input.nfcUid ? 'nfc' : 'nik',
    };
    citizens.push(citizen);
    return citizen;
  }

  return requestJson<Citizen>(DB_BASE_URL, ENDPOINTS.registerCitizen, {
    method: 'POST',
    body: {
      nik: input.nik.trim(),
      name: input.name.trim(),
      nfc_uid: input.nfcUid,
      linked_via: input.nfcUid ? 'nfc' : 'nik',
    },
  });
}

export async function findCitizenByNfc(nfcUid: string): Promise<Citizen> {
  if (USE_MOCK_DB) {
    await delay();
    const citizen = citizens.find((c) => c.nfcUid === nfcUid);
    if (!citizen) throw new ApiError('e-KTP belum terdaftar di sistem.');
    return citizen;
  }

  return requestJson<Citizen>(DB_BASE_URL, ENDPOINTS.citizenByNfc(nfcUid));
}

export async function findCitizenByNik(nik: string): Promise<Citizen> {
  if (USE_MOCK_DB) {
    await delay();
    const citizen = citizens.find((c) => c.nik === nik);
    if (!citizen) throw new ApiError('Peserta dengan NIK tersebut tidak ditemukan.');
    return citizen;
  }

  return requestJson<Citizen>(DB_BASE_URL, ENDPOINTS.citizenByNik(nik));
}

export type OfficerDashboard = {
  todayCount: number;
  todayByStatus: Record<ScanStatus, number>;
  recent: ScanHistory[];
};

export async function getOfficerDashboard(officerId: string): Promise<OfficerDashboard> {
  const mine = await getOfficerHistory(officerId);
  const today = mine.filter((s) => daysAgo(s.createdAt) === 0);
  const todayByStatus: Record<ScanStatus, number> = { normal: 0, lelah: 0, mabuk: 0 };
  today.forEach((s) => todayByStatus[s.status]++);
  return { todayCount: today.length, todayByStatus, recent: mine.slice(0, 5) };
}

export async function getOfficerHistory(officerId: string): Promise<ScanHistory[]> {
  if (USE_MOCK_DB) {
    await delay(500);
    return sortByNewest(scanHistories.filter((s) => s.officer.id === officerId));
  }

  const items = await requestJson<ScanHistory[]>(DB_BASE_URL, ENDPOINTS.officerScans(officerId));
  return sortByNewest(items);
}

export async function analyzeMotion(
  recording: MotionRecording,
  meta?: { ktpUid?: string; officerId?: string }
): Promise<AnalysisResult> {
  if (recording.samples.length < 20) {
    throw new ApiError('Data sensor terlalu sedikit (minimal 1 detik), ulangi perekaman.');
  }

  if (USE_MOCK_AI) {
    await delay(1500);
    const roll = Math.random();
    const status: ScanStatus = roll < 0.65 ? 'normal' : roll < 0.88 ? 'lelah' : 'mabuk';
    return {
      status,
      confidence: Number((0.78 + Math.random() * 0.2).toFixed(2)),
      metrics: metricsFor(status, recording.samples.length),
    };
  }

  const payload = buildPredictPayload(recording, meta?.ktpUid, meta?.officerId);
  const rawResponse = await requestJson<Record<string, unknown>>(
    AI_BASE_URL,
    ENDPOINTS.predictGait,
    {
      method: 'POST',
      body: payload,
    }
  );
  return parsePredictResponse(rawResponse, recording.samples.length);
}

export async function saveScan(input: {
  citizen: Citizen;
  officer: Officer;
  result: AnalysisResult;
  notes?: string;
  accelPreview: number[];
  gyroPreview: number[];
}): Promise<ScanHistory> {
  if (USE_MOCK_DB) {
    await delay(900);
    const scan: ScanHistory = {
      id: `scan-${Date.now()}`,
      citizen: { id: input.citizen.id, nik: input.citizen.nik, name: input.citizen.name },
      officer: { id: input.officer.id, name: input.officer.name },
      location: input.officer.post,
      status: input.result.status,
      confidence: input.result.confidence,
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
      metrics: input.result.metrics,
      accelPreview: input.accelPreview,
      gyroPreview: input.gyroPreview,
    };
    scanHistories.unshift(scan);
    return scan;
  }

  return requestJson<ScanHistory>(DB_BASE_URL, ENDPOINTS.scans, {
    method: 'POST',
    body: {
      citizen_id: input.citizen.id,
      officer_id: input.officer.id,
      location: input.officer.post,
      status: input.result.status,
      confidence: input.result.confidence,
      metrics: input.result.metrics,
      notes: input.notes?.trim() || undefined,
      accel_preview: input.accelPreview,
      gyro_preview: input.gyroPreview,
    },
  });
}

export async function getCitizenHistory(citizenId: string): Promise<ScanHistory[]> {
  if (USE_MOCK_DB) {
    await delay(500);
    return sortByNewest(scanHistories.filter((s) => s.citizen.id === citizenId));
  }

  const items = await requestJson<ScanHistory[]>(DB_BASE_URL, ENDPOINTS.citizenScans(citizenId));
  return sortByNewest(items);
}

export async function getScanById(id: string): Promise<ScanHistory> {
  if (USE_MOCK_DB) {
    await delay(400);
    const scan = scanHistories.find((s) => s.id === id);
    if (!scan) throw new ApiError('Data pemeriksaan tidak ditemukan.');
    return scan;
  }

  return requestJson<ScanHistory>(DB_BASE_URL, ENDPOINTS.scanById(id));
}

function sortByNewest(items: ScanHistory[]) {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}