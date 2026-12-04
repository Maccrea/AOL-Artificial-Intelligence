import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { CitizenCard } from '@/components/scan/citizen-card';
import { MetricGrid } from '@/components/scan/metric-grid';
import { ResultCard } from '@/components/scan/result-card';
import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { SCAN_STEPS, StepIndicator } from '@/components/ui/step-indicator';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useOfficer } from '@/context/auth';
import { useScanFlow } from '@/context/scan-flow';
import { summarize } from '@/hooks/use-motion-recorder';
import { useTheme } from '@/hooks/use-theme';
import { analyzeMotion, saveScan } from '@/services/api';
import type { AnalysisResult, ScanHistory } from '@/types';

/** Section 3: Hasil analisis ML + catatan + simpan ke riwayat peserta. */
export default function HasilScreen() {
  const theme = useTheme();
  const officer = useOfficer();
  const flow = useScanFlow();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<ScanHistory | null>(null);

  const recording = flow.recording;

  // Kirim data sensor ke model ML.
  useEffect(() => {
    if (!recording) return;
    let active = true;
    setResult(null);
    setError(undefined);
    analyzeMotion(recording)
      .then((r) => active && setResult(r))
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [recording, attempt]);

  const finish = () => {
    flow.reset();
    router.dismissTo('/petugas');
  };

  const nextParticipant = () => {
    flow.reset();
    router.dismissTo('/petugas/scan/identifikasi');
  };

  // --- Berhasil disimpan ---
  // (dicek sebelum guard di bawah, karena flow.reset() mengosongkan citizen/recording)
  if (saved) {
    return (
      <Screen
        edges={['top', 'bottom']}
        scroll={false}
        contentStyle={styles.successWrap}
        footer={
          <>
            <Button title="Periksa Peserta Lain" icon="nfc" size="lg" onPress={nextParticipant} />
            <Button title="Kembali ke Beranda" variant="ghost" onPress={finish} />
          </>
        }>
        <Animated.View entering={ZoomIn.duration(400)} style={[styles.successCircle, { backgroundColor: theme.successSoft }]}>
          <Icon name="checkCircle" size={64} color="success" />
        </Animated.View>
        <ThemedText type="title" style={styles.textCenter}>
          Tersimpan ke riwayat
        </ThemedText>
        <ThemedText type="default" themeColor="textSecondary" style={styles.textCenter}>
          Hasil pemeriksaan {saved.citizen.name} sudah masuk ke riwayat peserta dan bisa dilihat dari akunnya.
        </ThemedText>
        <Button
          title="Lihat detail"
          variant="secondary"
          size="sm"
          onPress={() => router.push({ pathname: '/pemeriksaan/[id]', params: { id: saved.id } })}
        />
      </Screen>
    );
  }

  if (!flow.citizen || !recording) return <Redirect href="/petugas" />;
  const citizen = flow.citizen;

  const save = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const scan = await saveScan({
        citizen,
        officer,
        result,
        notes,
        accelPreview: summarize(recording.samples, 'accel'),
        gyroPreview: summarize(recording.samples, 'gyro'),
      });
      setSaved(scan);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View>
      <AppHeader title="Hasil Pemeriksaan" />
      <View style={styles.steps}>
        <StepIndicator steps={SCAN_STEPS} current={2} />
      </View>
    </View>
  );

  // --- Menunggu hasil ML ---
  if (!result) {
    return (
      <Screen edges={['top', 'bottom']} scroll={false} header={header} contentStyle={styles.centerWrap}>
        {error ? (
          <>
            <ErrorState message={error} onRetry={() => setAttempt((a) => a + 1)} />
            <Button title="Rekam Ulang" variant="outline" onPress={() => router.replace('/petugas/scan/rekam')} />
          </>
        ) : (
          <>
            <LoadingState label="Mengirim data sensor ke model AI..." />
            <ThemedText type="caption" themeColor="textMuted" style={styles.textCenter}>
              {recording.samples.length} sampel accelerometer & gyroscope
            </ThemedText>
          </>
        )}
      </Screen>
    );
  }

  // --- Hasil tersedia ---
  return (
    <Screen
      edges={['top', 'bottom']}
      header={header}
      footer={
        <>
          <Button title="Simpan ke Riwayat Peserta" icon="checkCircle" size="lg" loading={saving} onPress={save} />
          <Button title="Rekam Ulang" variant="ghost" disabled={saving} onPress={() => router.replace('/petugas/scan/rekam')} />
        </>
      }>
      <Animated.View entering={FadeInDown.duration(400)}>
        <ResultCard status={result.status} confidence={result.confidence} />
      </Animated.View>

      <View style={styles.section}>
        <ThemedText type="heading">Rincian gerakan</ThemedText>
        <MetricGrid metrics={result.metrics} />
      </View>

      <View style={styles.section}>
        <ThemedText type="heading">Peserta</ThemedText>
        <CitizenCard citizen={citizen} />
      </View>

      <TextField
        label="Catatan petugas (opsional)"
        icon="note"
        placeholder="Mis. kondisi peserta, bau alkohol, keluhan, tindakan lanjutan..."
        multiline
        value={notes}
        onChangeText={setNotes}
        maxLength={500}
        hint={`${notes.length}/500`}
      />

      {error && (
        <ThemedText type="small" themeColor="danger">
          {error}
        </ThemedText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  section: {
    gap: Spacing.two,
  },
  centerWrap: {
    justifyContent: 'center',
    gap: Spacing.three,
  },
  successWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  successCircle: {
    width: 120,
    height: 120,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCenter: {
    textAlign: 'center',
  },
});
