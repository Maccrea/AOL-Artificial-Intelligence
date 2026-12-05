import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { MetricGrid } from '@/components/scan/metric-grid';
import { ResultCard } from '@/components/scan/result-card';
import { SensorChartCard } from '@/components/scan/sensor-chart-card';
import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Card } from '@/components/ui/card';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getScanById } from '@/services/api';
import { formatDateTime, maskNik } from '@/utils/format';

/** Detail Pemeriksaan (modal). Dibuka dari riwayat petugas maupun user. */
export default function DetailPemeriksaan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const theme = useTheme();
  const { data: scan, loading, error, reload } = useAsync(() => getScanById(id), [id]);

  if (!session) return <Redirect href="/login" />;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen
      edges={['top', 'bottom']}
      header={<AppHeader title="Detail Pemeriksaan" subtitle={scan ? `#${scan.id}` : undefined} onClose={close} />}>
      {loading ? (
        <LoadingState />
      ) : error || !scan ? (
        <ErrorState message={error?.message ?? 'Data tidak ditemukan.'} onRetry={reload} />
      ) : (
        <>
          <ResultCard status={scan.status} confidence={scan.confidence} footnote={formatDateTime(scan.createdAt)} />

          <Card variant="outlined" style={styles.infoCard}>
            {session.role === 'petugas' ? (
              <ListRow icon="user" label="Peserta" value={`${scan.citizen.name} · ${maskNik(scan.citizen.nik)}`} />
            ) : (
              <ListRow icon="shield" label="Petugas pemeriksa" value={scan.officer.name} />
            )}
            <ListRow icon="location" label="Lokasi / Pos" value={scan.location} />
            <ListRow icon="calendar" label="Tanggal & waktu" value={formatDateTime(scan.createdAt)} />
          </Card>

          <View style={styles.section}>
            <ThemedText type="heading">Metrik gerakan</ThemedText>
            <MetricGrid metrics={scan.metrics} />
          </View>

          <View style={styles.section}>
            <ThemedText type="heading">Grafik ringkas</ThemedText>
            <SensorChartCard
              title="Accelerometer"
              subtitle="Magnitudo percepatan selama 15 detik"
              icon="pulse"
              height={80}
              series={[{ data: scan.accelPreview, color: theme.chart1 }]}
            />
            <SensorChartCard
              title="Gyroscope"
              subtitle="Magnitudo rotasi selama 15 detik"
              icon="sensor"
              height={80}
              series={[{ data: scan.gyroPreview, color: theme.chart2 }]}
            />
          </View>

          <View style={styles.section}>
            <ThemedText type="heading">Catatan petugas</ThemedText>
            <Card variant="filled">
              <ThemedText type="default" themeColor={scan.notes ? 'text' : 'textMuted'}>
                {scan.notes ?? 'Tidak ada catatan.'}
              </ThemedText>
            </Card>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    gap: 0,
    paddingVertical: Spacing.two,
  },
  section: {
    gap: Spacing.two,
  },
});
