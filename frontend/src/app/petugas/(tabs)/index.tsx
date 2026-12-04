import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ScanHistoryItem } from '@/components/scan/scan-history-item';
import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { APP_NAME, STATUS_META } from '@/constants/app';
import { Radius, Spacing } from '@/constants/theme';
import { useOfficer } from '@/context/auth';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { getOfficerDashboard } from '@/services/api';
import type { ScanStatus } from '@/types';
import { formatDate } from '@/utils/format';

/** Dashboard Petugas: ringkasan scan hari ini + tombol mulai + riwayat terakhir. */
export default function PetugasHome() {
  const officer = useOfficer();
  const theme = useTheme();
  const { data, loading, error, refreshing, refresh, reload } = useAsync(
    () => getOfficerDashboard(officer.id),
    [officer.id]
  );

  return (
    <Screen
      header={<AppHeader title={APP_NAME} large right={<Avatar name={officer.name} size={36} />} />}
      refreshing={refreshing}
      onRefresh={refresh}>
      <View style={styles.greeting}>
        <ThemedText type="title">Selamat bertugas, {officer.name.split(' ')[0]}</ThemedText>
        <View style={styles.row}>
          <Icon name="location" size={14} color="textSecondary" />
          <ThemedText type="small" themeColor="textSecondary">
            {officer.post}
          </ThemedText>
        </View>
      </View>

      {/* Ringkasan hari ini */}
      <Card variant="tinted" tint="primary" style={styles.summary}>
        <View style={styles.summaryTop}>
          <View>
            <ThemedText type="small" themeColor="onPrimary" style={styles.dim}>
              Pemeriksaan hari ini
            </ThemedText>
            <ThemedText themeColor="onPrimary" style={styles.bigNumber}>
              {loading ? '–' : (data?.todayCount ?? 0)}
            </ThemedText>
          </View>
          <View style={[styles.summaryIcon, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
            <Icon name="pulse" size={26} color="onPrimary" />
          </View>
        </View>
        <ThemedText type="caption" themeColor="onPrimary" style={styles.dim}>
          {formatDate(new Date().toISOString())}
        </ThemedText>
        <View style={styles.breakdown}>
          {(Object.keys(STATUS_META) as ScanStatus[]).map((s) => (
            <View key={s} style={[styles.breakdownItem, { backgroundColor: theme.background }]}>
              <View style={[styles.dot, { backgroundColor: theme[STATUS_META[s].color] }]} />
              <ThemedText type="caption" themeColor="textSecondary">
                {STATUS_META[s].label}
              </ThemedText>
              <ThemedText type="defaultBold">{data?.todayByStatus[s] ?? 0}</ThemedText>
            </View>
          ))}
        </View>
      </Card>

      <Button
        title="Mulai Pemeriksaan Baru"
        icon="nfc"
        size="lg"
        onPress={() => router.push('/petugas/scan/identifikasi')}
      />

      <View>
        <SectionHeader
          title="Pemeriksaan Terakhir"
          actionLabel="Lihat semua"
          onAction={() => router.navigate('/petugas/riwayat')}
        />
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : data && data.recent.length > 0 ? (
          data.recent.map((item, i) => (
            <View key={item.id}>
              {i > 0 && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
              <ScanHistoryItem
                item={item}
                perspective="petugas"
                onPress={() => router.push({ pathname: '/pemeriksaan/[id]', params: { id: item.id } })}
              />
            </View>
          ))
        ) : (
          <EmptyState
            icon="history"
            title="Belum ada pemeriksaan"
            description="Tekan tombol di atas untuk memulai pemeriksaan pertama."
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: {
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  summary: {
    gap: Spacing.two,
    padding: Spacing.four,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  dim: {
    opacity: 0.85,
  },
  bigNumber: {
    fontSize: 56,
    lineHeight: 62,
    fontWeight: 800,
  },
  summaryIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdown: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  breakdownItem: {
    flex: 1,
    borderRadius: Radius.md,
    padding: Spacing.two + 2,
    gap: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 44 + Spacing.three,
  },
});
