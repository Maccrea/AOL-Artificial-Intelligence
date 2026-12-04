import { useEffect, useRef, useState } from 'react';

import { citizens } from '@/services/mock-data';

export type NfcStatus = 'idle' | 'scanning' | 'success' | 'error';

/**
 * Pembaca NFC e-KTP — MASIH SIMULASI.
 * TODO: ganti isi `read()` dengan `react-native-nfc-manager` (butuh development build,
 * tidak jalan di Expo Go). Kembalikan UID chip e-KTP dalam bentuk string hex.
 */
export function useNfcReader() {
  const [status, setStatus] = useState<NfcStatus>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearTimer(), []);

  function clearTimer() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }

  function read() {
    clearTimer();
    setStatus('scanning');
    return new Promise<string>((resolve) => {
      timer.current = setTimeout(() => {
        // Simulasi: 80% e-KTP terdaftar, 20% kartu tak dikenal.
        const known = citizens.filter((c) => c.nfcUid);
        const uid =
          Math.random() < 0.8
            ? known[Math.floor(Math.random() * known.length)].nfcUid!
            : '04FFFFFFFFFF99';
        setStatus('success');
        resolve(uid);
      }, 1600);
    });
  }

  function cancel() {
    clearTimer();
    setStatus('idle');
  }

  return {
    status,
    /** Belum dicek beneran. Nanti pakai NfcManager.isSupported(). */
    isSupported: true,
    read,
    cancel,
    setStatus,
  };
}
