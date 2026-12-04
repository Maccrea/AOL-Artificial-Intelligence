import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CitizenCard } from '@/components/scan/citizen-card';
import { NfcTapAnimation } from '@/components/scan/nfc-tap-animation';
import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { SCAN_STEPS, StepIndicator } from '@/components/ui/step-indicator';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useScanFlow } from '@/context/scan-flow';
import { useNfcReader } from '@/hooks/use-nfc-reader';
import { findCitizenByNfc, findCitizenByNik, getCitizenHistory } from '@/services/api';
import type { ScanHistory } from '@/types';

/** Section 1: Identifikasi peserta lewat tap e-KTP (atau NIK manual). */
export default function IdentifikasiScreen() {
  const flow = useScanFlow();
  const nfc = useNfcReader();
  const [manual, setManual] = useState(false);
  const [nik, setNik] = useState('');
  const [error, setError] = useState<string>();
  const [searching, setSearching] = useState(false);
  const [lastScan, setLastScan] = useState<ScanHistory | null>(null);

  const citizen = flow.citizen;

  // Ambil status terakhir peserta untuk ditampilkan di kartu konfirmasi.
  useEffect(() => {
    if (!citizen) return;
    let active = true;
    getCitizenHistory(citizen.id)
      .then((list) => active && setLastScan(list[0] ?? null))
      .catch(() => active && setLastScan(null));
    return () => {
      active = false;
    };
  }, [citizen]);

  const close = () => {
    nfc.cancel();
    flow.reset();
    router.back();
  };

  const readKtp = async () => {
    setError(undefined);
    try {
      const uid = await nfc.read();
      setSearching(true);
      flow.setCitizen(await findCitizenByNfc(uid));
    } catch (e) {
      nfc.setStatus('error');
      setError(e instanceof Error ? e.message : 'Gagal membaca e-KTP.');
    } finally {
      setSearching(false);
    }
  };

  const searchNik = async () => {
    if (!/^\d{16}$/.test(nik)) {
      setError('NIK harus 16 digit angka.');
      return;
    }
    setError(undefined);
    setSearching(true);
    try {
      flow.setCitizen(await findCitizenByNik(nik));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Peserta tidak ditemukan.');
    } finally {
      setSearching(false);
    }
  };

  const rescan = () => {
    flow.setCitizen(null);
    setLastScan(null);
    nfc.setStatus('idle');
    setNik('');
  };

  const header = (
    <View>
      <AppHeader title="Identifikasi Peserta" onClose={close} />
      <View style={styles.steps}>
        <StepIndicator steps={SCAN_STEPS} current={0} />
      </View>
    </View>
  );

  // --- Peserta ditemukan: konfirmasi ---
  if (citizen) {
    return (
      <Screen
        edges={['top', 'bottom']}
        header={header}
        footer={
          <>
            <Button title="Benar, Lanjutkan" icon="chevronRight" size="lg" onPress={() => router.push('/petugas/scan/rekam')} />
            <Button title="Bukan peserta ini, scan ulang" variant="ghost" onPress={rescan} />
          </>
        }>
        <View style={styles.titleBlock}>
          <ThemedText type="title">Konfirmasi peserta</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Pastikan data di bawah sesuai dengan orang yang akan diperiksa.
          </ThemedText>
        </View>
        <CitizenCard citizen={citizen} lastScan={lastScan} />
      </Screen>
    );
  }

  // --- Input NIK manual ---
  if (manual) {
    return (
      <Screen
        edges={['top', 'bottom']}
        header={header}
        footer={
          <>
            <Button title="Cari Peserta" icon="search" size="lg" loading={searching} onPress={searchNik} />
            <Button title="Kembali ke Tap e-KTP" variant="ghost" icon="nfc" onPress={() => { setManual(false); setError(undefined); }} />
          </>
        }>
        <View style={styles.titleBlock}>
          <ThemedText type="title">Input NIK manual</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Gunakan jika chip e-KTP rusak atau tidak terbaca.
          </ThemedText>
        </View>
        <TextField
          label="NIK peserta"
          icon="idCard"
          placeholder="16 digit NIK"
          keyboardType="number-pad"
          maxLength={16}
          value={nik}
          onChangeText={(t) => setNik(t.replace(/\D/g, ''))}
          onSubmitEditing={searchNik}
          error={error}
          hint={`${nik.length}/16 digit`}
          autoFocus
        />
      </Screen>
    );
  }

  // --- Tap e-KTP ---
  const scanning = nfc.status === 'scanning' || searching;
  return (
    <Screen
      edges={['top', 'bottom']}
      header={header}
      footer={
        <>
          {scanning ? (
            <Button title="Batal" variant="outline" size="lg" disabled={searching} onPress={() => nfc.cancel()} />
          ) : (
            <Button title={error ? 'Coba Lagi' : 'Mulai Baca e-KTP'} icon="nfc" size="lg" onPress={readKtp} />
          )}
          <Button title="Input NIK manual" variant="ghost" onPress={() => { nfc.cancel(); setError(undefined); setManual(true); }} />
        </>
      }>
      <View style={styles.center}>
        <NfcTapAnimation active={scanning} size={230} />
        <ThemedText type="title" style={styles.textCenter}>
          {searching ? 'Mencari data peserta...' : scanning ? 'Membaca e-KTP...' : 'Tempelkan e-KTP'}
        </ThemedText>
        <ThemedText type="default" themeColor="textSecondary" style={styles.textCenter}>
          Minta peserta menempelkan e-KTP ke bagian belakang HP (dekat kamera) dan tahan sampai bergetar.
        </ThemedText>
      </View>
      {error && (
        <Card variant="tinted" tint="dangerSoft">
          <ThemedText type="smallBold" themeColor="danger">
            {error}
          </ThemedText>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  titleBlock: {
    gap: Spacing.one,
  },
  center: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingTop: Spacing.four,
  },
  textCenter: {
    textAlign: 'center',
  },
});
