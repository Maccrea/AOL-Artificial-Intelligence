import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Vibration } from 'react-native';

export type NfcStatus = 'idle' | 'scanning' | 'success' | 'error';

let NfcManager: any = null;
let NfcTech: any = null;

try {
  const nfcModule = require('react-native-nfc-manager');
  NfcManager = nfcModule.default;
  NfcTech = nfcModule.NfcTech;
} catch {
  NfcManager = null;
  NfcTech = null;
}

function formatTagUid(rawId: unknown): string {
  if (!rawId) return '';
  if (typeof rawId === 'string') {
    return rawId.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
  }
  if (Array.isArray(rawId)) {
    return rawId
      .map((byte) => Number(byte).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return String(rawId).toUpperCase();
}

export function useNfcReader() {
  const [status, setStatus] = useState<NfcStatus>('idle');
  const activeRef = useRef(false);

  const cleanup = useCallback(async () => {
    activeRef.current = false;
    if (NfcManager) {
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch {}
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const cancel = useCallback(() => {
    cleanup();
    setStatus('idle');
  }, [cleanup]);

  const read = useCallback(async (): Promise<string> => {
    await cleanup();
    setStatus('scanning');
    activeRef.current = true;

    if (!NfcManager || !NfcTech || Platform.OS === 'web') {
      setStatus('error');
      throw new Error('Modul NFC native tidak tersedia di lingkungan ini. Gunakan input NIK manual.');
    }

    try {
      const supported = await NfcManager.isSupported();
      if (!supported) {
        setStatus('error');
        throw new Error('Perangkat ini tidak memiliki sensor NFC. Silakan gunakan NIK manual.');
      }

      await NfcManager.start();

      const enabled = await NfcManager.isEnabled();
      if (!enabled) {
        setStatus('error');
        throw new Error('NFC HP belum aktif. Nyalakan NFC di pengaturan HP lalu coba lagi.');
      }

      const techs = [NfcTech.IsoDep, NfcTech.NfcA, NfcTech.Ndef].filter(Boolean);
      await NfcManager.requestTechnology(techs, {
        alertMessage: 'Tempelkan e-KTP ke bagian belakang HP',
      });

      const tag = await NfcManager.getTag();
      const uid = formatTagUid(tag?.id);

      if (!uid) {
        throw new Error('Chip kartu terbaca kosong. Tahan posisi e-KTP sedikit lebih lama.');
      }

      Vibration.vibrate(80);
      setStatus('success');
      return uid;
    } catch (err: any) {
      if (!activeRef.current) {
        throw new Error('Pembacaan dibatalkan.');
      }
      setStatus('error');
      const msg = String(err?.message ?? '');
      if (msg.toLowerCase().includes('cancel')) {
        throw new Error('Pembacaan NFC dibatalkan.');
      }
      throw err instanceof Error ? err : new Error('Gagal membaca chip NFC e-KTP.');
    } finally {
      activeRef.current = false;
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch {}
    }
  }, [cleanup]);

  return {
    status,
    setStatus,
    read,
    cancel,
  };
}