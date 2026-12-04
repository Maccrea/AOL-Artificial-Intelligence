/**
 * Tipe data bersama. Bentuknya disamakan dengan tabel Supabase / response FastAPI
 * supaya branch api-fetch tinggal mengisi data asli tanpa mengubah UI.
 */

export type Role = 'petugas' | 'user';

/** Hasil klasifikasi model ML. */
export type ScanStatus = 'normal' | 'lelah' | 'mabuk';

export type Officer = {
  id: string;
  name: string;
  nip: string;
  email: string;
  /** Nama pos / lokasi tugas petugas. */
  post: string;
};

export type Citizen = {
  id: string;
  nik: string;
  name: string;
  /** UID chip NFC e-KTP (kalau pernah di-tap). */
  nfcUid?: string;
  /** Cara akun dihubungkan saat login/daftar. */
  linkedVia: 'nfc' | 'nik';
};

export type GaitMetrics = {
  /** Kestabilan langkah, 0-100. */
  stepStability: number;
  /** Langkah per menit. */
  cadence: number;
  /** Simetri langkah kiri-kanan, 0-100. */
  symmetry: number;
  /** Indeks goyangan tubuh, 0-1 (makin besar makin goyang). */
  swayIndex: number;
};

/** Satu baris di tabel `scan_histories`. */
export type ScanHistory = {
  id: string;
  citizen: Pick<Citizen, 'id' | 'nik' | 'name'>;
  officer: Pick<Officer, 'id' | 'name'>;
  location: string;
  status: ScanStatus;
  /** 0-1 */
  confidence: number;
  notes?: string;
  /** ISO string */
  createdAt: string;
  metrics: GaitMetrics;
  /** Ringkasan magnitudo accelerometer (~40 titik) untuk grafik kecil. */
  accelPreview: number[];
  /** Ringkasan magnitudo gyroscope (~40 titik) untuk grafik kecil. */
  gyroPreview: number[];
};

/** Satu sampel sensor (accelerometer + gyroscope). */
export type MotionSample = {
  /** Detik sejak mulai rekam. */
  t: number;
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
};

export type MotionRecording = {
  samples: MotionSample[];
  durationMs: number;
};

/** Response dari endpoint ML (FastAPI). */
export type AnalysisResult = {
  status: ScanStatus;
  confidence: number;
  metrics: GaitMetrics;
};

export type Session =
  | { role: 'petugas'; officer: Officer }
  | { role: 'user'; citizen: Citizen };
