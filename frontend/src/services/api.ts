/**
 * ============================================================
 *  PINTU DATA UTAMA (`api-fetch`)
 * ============================================================
 * Semua screen mengambil & mengirim data HANYA lewat fungsi di file ini.
 *
 * Saklar diatur lewat file `frontend/.env.local`:
 * - EXPO_PUBLIC_USE_MOCK_AI=true  -> prediksi AI masih simulasi
 * - EXPO_PUBLIC_USE_MOCK_AI=false -> nembak FastAPI Macrea beneran!
 * - EXPO_PUBLIC_USE_MOCK_DB=true  -> Login & Riwayat masih pakai mock-data
 * - EXPO_PUBLIC_USE_MOCK_DB=false -> nembak Backend Sean (Supabase) beneran!
 *
 * Cari tulisan `🔧 GANTI` untuk bagian yang perlu dicocokkan setelah
 * Macrea & Sean memberikan format JSON pastinya.
 */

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

// ============================================================
// KONFIGURASI ALAMAT SERVER (dibaca dari frontend/.env.local)
// ============================================================

const AI_BASE_URL = (process.env.EXPO_PUBLIC_AI_URL ?? 'http://10.41.53.120:8000').replace(
  /\/+$/,
  ''
);
const DB_BASE_URL = (process.env.EXPO_PUBLIC_DB_URL ?? 'http://10.41.53.120:8000').replace(
  /\/+$/,
  ''
);

const USE_MOCK_AI = (process.env.EXPO_PUBLIC_USE_MOCK_AI ?? 'true').toLowerCase() === 'true';
const USE_MOCK_DB = (process.env.EXPO_PUBLIC_USE_MOCK_DB ?? 'true').toLowerCase() === 'true';

const REQUEST_TIMEOUT_MS = 15_000;

// 🔧 GANTI: Daftar path endpoint (sesuaikan kalau Macrea / Sean mengubah URL-nya)
const ENDPOINTS = {
  // Endpoint FastAPI Macrea
  predictGait: '/api/predict-gait',

  // Endpoint Backend Sean (Supabase)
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

// ============================================================
// HELPER HTTP FETCH + PENANGANAN ERROR RAMAH
// ============================================================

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

// ============================================================
// MAPPING DATA AI MACREA (SENSOR <-> HASIL PREDIKSI)
// ============================================================

/**
 * 🔧 GANTI: Sesuaikan bentuk JSON ini dengan `class ...(BaseModel)` di `main.py` Macrea!
 * Saat ini mengirim array sumbu accelerometer & gyroscope + daftar sampel lengkap.
 */
function buildPredictPayload(recording: MotionRecording) {
  return {
    duration_ms: recording.durationMs,
    acc_x: recording.samples.map((s) => s.ax),
    acc_y: recording.samples.map((s) => s.ay),
    acc_z: recording.samples.map((s) => s.az),
    gyro_x: recording.samples.map((s) => s.gx),
    gyro_y: recording.samples.map((s) => s.gy),
    gyro_z: recording.samples.map((s) => s.gz),
  };
}

/**
 * Menyamakan berbagai kemungkinan nama label dari AI Macrea menjadi `'normal' | 'lelah' | 'mabuk'`.
 */
function normalizeScanStatus(raw: unknown): ScanStatus {
  const text = String(raw ?? '')
    .trim()
    .toLowerCase();

  if (['mabuk', 'drunk', 'intoxicated', '2'].includes(text)) return 'mabuk';
  if (['lelah', 'capek', 'tired', 'fatigue', '1'].includes(text)) return 'lelah';
  if (['normal', 'jalan biasa', 'jalan_biasa', 'biasa', '0'].includes(text)) return 'normal';

  throw new ApiError(`Label prediksi AI tidak dikenali: "${String(raw)}"`);
}

/**
 * 🔧 GANTI: Sesuaikan pembacaan field response JSON dari `/api/predict-gait` Macrea.
 * Sudah mendukung beberapa nama field umum (`status` / `prediction` / `label` / `hasil`).
 */
function parsePredictResponse(
  raw: Record<string, unknown>,
  sampleCount: number
): AnalysisResult {
  const rawStatus = raw.status ?? raw.prediction ?? raw.label ?? raw.hasil ?? raw.result;
  const status = normalizeScanStatus(rawStatus);

  const rawConf = Number(raw.confidence ?? raw.probability ?? raw.akurasi ?? raw.score ?? 0.85);
  const normalizedConf = rawConf > 1 ? rawConf / 100 : rawConf;
  const confidence = Number(Math.max(0, Math.min(1, normalizedConf)).toFixed(2));

  const rawMetrics = raw.metrics as Partial<GaitMetrics> | undefined;
  const fallback = metricsFor(status, sampleCount);
  const metrics: GaitMetrics = {
    stepStability: Number(rawMetrics?.stepStability ?? fallback.stepStability),
    cadence: Number(rawMetrics?.cadence ?? fallback.cadence),
    symmetry: Number(rawMetrics?.symmetry ?? fallback.symmetry),
    swayIndex: Number(rawMetrics?.swayIndex ?? fallback.swayIndex),
  };

  return { status, confidence, metrics };
}

// ============================================================
// ---------- AUTH ----------
// ============================================================

/** Petugas login pakai email atau NIP + password. */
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

  // 🔧 GANTI: sesuaikan nama field login sesuai backend Sean
  return requestJson<Officer>(DB_BASE_URL, ENDPOINTS.loginOfficer, {
    method: 'POST',
    body: { identifier: identifier.trim(), password },
  });
}

/** Peserta login dengan tap e-KTP (UID NFC). */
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

/** Peserta login dengan NIK manual (HP tidak support NFC). */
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

  // 🔧 GANTI: sesuaikan field registrasi peserta dengan tabel Supabase Sean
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

// ============================================================
// ---------- PETUGAS ----------
// ============================================================

/** Cari peserta dari UID NFC e-KTP yang di-tap petugas. */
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

/** Kirim data sensor ke FastAPI Macrea, model ML mengembalikan status + confidence. */
export async function analyzeMotion(recording: MotionRecording): Promise<AnalysisResult> {
  if (recording.samples.length === 0) {
    throw new ApiError('Data sensor kosong, ulangi perekaman.');
  }

  if (USE_MOCK_AI) {
    await delay(1800);
    const roll = Math.random();
    const status: ScanStatus = roll < 0.65 ? 'normal' : roll < 0.88 ? 'lelah' : 'mabuk';
    return {
      status,
      confidence: Number((0.72 + Math.random() * 0.26).toFixed(2)),
      metrics: metricsFor(status, recording.samples.length),
    };
  }

  const payload = buildPredictPayload(recording);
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

/** Simpan hasil pemeriksaan ke tabel `scan_histories` lewat Backend Sean. */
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
      metrics: input.result.metrics,
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
      accelPreview: input.accelPreview,
      gyroPreview: input.gyroPreview,
    };
    scanHistories.unshift(scan);
    return scan;
  }

  // 🔧 GANTI: sesuaikan nama field body ini dengan endpoint simpan riwayat buatan Sean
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

// ============================================================
// ---------- USER / PESERTA ----------
// ============================================================

export async function getCitizenHistory(citizenId: string): Promise<ScanHistory[]> {
  if (USE_MOCK_DB) {
    await delay(500);
    return sortByNewest(scanHistories.filter((s) => s.citizen.id === citizenId));
  }

  const items = await requestJson<ScanHistory[]>(DB_BASE_URL, ENDPOINTS.citizenScans(citizenId));
  return sortByNewest(items);
}

// ============================================================
// ---------- BERSAMA ----------
// ============================================================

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
