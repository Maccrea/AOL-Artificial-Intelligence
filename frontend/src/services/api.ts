/**
 * ============================================================
 *  KONTRAK DATA UNTUK BRANCH `api-fetch`
 * ============================================================
 * Semua screen HANYA mengambil data lewat fungsi-fungsi di file ini.
 * Sekarang isinya masih MOCK (data dummy + delay).
 *
 * Tugas api-fetch: ganti isi tiap fungsi dengan panggilan Supabase / FastAPI
 * tanpa mengubah nama fungsi, parameter, dan tipe return-nya. UI tidak perlu diubah.
 * Kalau gagal, lempar `ApiError` dengan pesan yang ramah, nanti ditampilkan di UI.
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
  MotionRecording,
  Officer,
  ScanHistory,
  ScanStatus,
} from '@/types';
import { daysAgo } from '@/utils/format';

export class ApiError extends Error {}

const delay = (ms = 600) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ---------- AUTH ----------

/** Petugas login pakai email atau NIP + password. (Supabase Auth) */
export async function loginOfficer(identifier: string, password: string): Promise<Officer> {
  await delay(800);
  const id = identifier.trim().toLowerCase();
  const officer = officers.find((o) => o.email === id || o.nip === id);
  if (!officer || password !== DEMO_PASSWORD) {
    throw new ApiError('Email/NIP atau password salah.');
  }
  return officer;
}

/** Peserta login dengan tap e-KTP (UID NFC). */
export async function loginCitizenByNfc(nfcUid: string): Promise<Citizen> {
  await delay();
  const citizen = citizens.find((c) => c.nfcUid === nfcUid);
  if (!citizen) throw new ApiError('e-KTP belum terdaftar. Silakan daftar terlebih dahulu.');
  return citizen;
}

/** Peserta login dengan NIK manual (HP tidak support NFC). */
export async function loginCitizenByNik(nik: string): Promise<Citizen> {
  await delay();
  const citizen = citizens.find((c) => c.nik === nik);
  if (!citizen) throw new ApiError('NIK belum terdaftar. Silakan daftar terlebih dahulu.');
  return citizen;
}

export async function registerCitizen(input: {
  nik: string;
  name: string;
  nfcUid?: string;
}): Promise<Citizen> {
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

// ---------- PETUGAS ----------

/** Cari peserta dari UID NFC e-KTP yang di-tap petugas. */
export async function findCitizenByNfc(nfcUid: string): Promise<Citizen> {
  await delay();
  const citizen = citizens.find((c) => c.nfcUid === nfcUid);
  if (!citizen) throw new ApiError('e-KTP belum terdaftar di sistem.');
  return citizen;
}

export async function findCitizenByNik(nik: string): Promise<Citizen> {
  await delay();
  const citizen = citizens.find((c) => c.nik === nik);
  if (!citizen) throw new ApiError('Peserta dengan NIK tersebut tidak ditemukan.');
  return citizen;
}

export type OfficerDashboard = {
  todayCount: number;
  todayByStatus: Record<ScanStatus, number>;
  recent: ScanHistory[];
};

export async function getOfficerDashboard(officerId: string): Promise<OfficerDashboard> {
  await delay(500);
  const mine = sortByNewest(scanHistories.filter((s) => s.officer.id === officerId));
  const today = mine.filter((s) => daysAgo(s.createdAt) === 0);
  const todayByStatus: Record<ScanStatus, number> = { normal: 0, lelah: 0, mabuk: 0 };
  today.forEach((s) => todayByStatus[s.status]++);
  return { todayCount: today.length, todayByStatus, recent: mine.slice(0, 5) };
}

export async function getOfficerHistory(officerId: string): Promise<ScanHistory[]> {
  await delay(500);
  return sortByNewest(scanHistories.filter((s) => s.officer.id === officerId));
}

/** Kirim data sensor ke FastAPI, model ML mengembalikan status + confidence. */
export async function analyzeMotion(recording: MotionRecording): Promise<AnalysisResult> {
  await delay(1800);
  if (recording.samples.length === 0) throw new ApiError('Data sensor kosong, ulangi perekaman.');
  const roll = Math.random();
  const status: ScanStatus = roll < 0.65 ? 'normal' : roll < 0.88 ? 'lelah' : 'mabuk';
  return {
    status,
    confidence: Number((0.72 + Math.random() * 0.26).toFixed(2)),
    metrics: metricsFor(status, recording.samples.length),
  };
}

/** Simpan hasil ke tabel `scan_histories`. */
export async function saveScan(input: {
  citizen: Citizen;
  officer: Officer;
  result: AnalysisResult;
  notes?: string;
  accelPreview: number[];
  gyroPreview: number[];
}): Promise<ScanHistory> {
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

// ---------- USER / PESERTA ----------

export async function getCitizenHistory(citizenId: string): Promise<ScanHistory[]> {
  await delay(500);
  return sortByNewest(scanHistories.filter((s) => s.citizen.id === citizenId));
}

// ---------- BERSAMA ----------

export async function getScanById(id: string): Promise<ScanHistory> {
  await delay(400);
  const scan = scanHistories.find((s) => s.id === id);
  if (!scan) throw new ApiError('Data pemeriksaan tidak ditemukan.');
  return scan;
}

function sortByNewest(items: ScanHistory[]) {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
