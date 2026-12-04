import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ResultCard } from '@/components/scan/result-card';
import { ScanHistoryItem } from '@/components/scan/scan-history-item';
import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { APP_NAME } from '@/constants/app';
import { Radius, Spacing } from '@/constants/theme';
import { useCitizen } from '@/context/auth';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getCitizenHistory } from '@/services/api';
import { formatDateTime, maskNik } from '@/utils/format';

/** Dashboard User: kartu status terakhir + kartu identitas e-KTP + riwayat singkat. */
export default function UserHome() {
  const citizen = useCitizen();
  const theme = useTheme();
  const { data, loading, error, refreshing, refresh, reload } = useAsync(
    () => getCitizenHistory(citizen.id),
    [citizen.id]
  );
  const latest = data?.[0];
  const openDetail = (id: string) => router.push({ pathname: '/pemeriksaan/[id]', params: { id } });

  return (
    <Screen
      header={<AppHeader title={APP_NAME} large right={<Avatar name={citizen.name} size={36} />} />}
      refreshing={refreshing}
      onRefresh={refresh}>
      <View style={styles.greeting}>
        <ThemedText type="title">Halo, {citizen.name.split(' ')[0]}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Pantau hasil pemeriksaan kondisi kamu di sini.
        </ThemedText>
      </View>

      {/* Kartu Status Terakhir */}
      {loading ? (
        <Card variant="filled">
          <LoadingState label="Memuat status terakhir..." />
        </Card>
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : latest ? (
        <ResultCard
          eyebrow="Status Terakhir"
          status={latest.status}
          confidence={latest.confidence}
          footnote={`${formatDateTime(latest.createdAt)} · ${latest.location}`}
          onPress={() => openDetail(latest.id)}
        />
      ) : (
        <Card variant="filled">
          <EmptyState
            icon="pulse"
            title="Belum ada pemeriksaan"
            description="Status akan muncul setelah petugas memeriksa kamu dengan tap e-KTP."
          />
        </Card>
      )}

      {/* Kartu Identitas */}
      <Card variant="outlined" style={styles.idCard}>
        <View style={[styles.idIcon, { backgroundColor: theme.successSoft }]}>
          <Icon name="shield" size={24} color="success" />
        </View>
        <View style={styles.flex}>
          <ThemedText type="defaultBold">e-KTP terhubung</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            NIK {maskNik(citizen.nik)}
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted">
            {citizen.linkedVia === 'nfc'
              ? 'Terverifikasi lewat tap e-KTP (NFC)'
              : 'Terhubung lewat input NIK manual'}
          </ThemedText>
        </View>
        <Icon name={citizen.linkedVia === 'nfc' ? 'nfc' : 'idCard'} size={20} color="textSecondary" />
      </Card>

      {data && data.length > 1 && (
        <View>
          <SectionHeader
            title="Pemeriksaan Sebelumnya"
            actionLabel="Lihat semua"
            onAction={() => router.navigate('/user/riwayat')}
          />
          {data.slice(1, 4).map((item, i) => (
            <View key={item.id}>
              {i > 0 && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
              <ScanHistoryItem item={item} perspective="user" onPress={() => openDetail(item.id)} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: {
    gap: Spacing.one,
  },
  idCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  idIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 44 + Spacing.three,
  },
});
