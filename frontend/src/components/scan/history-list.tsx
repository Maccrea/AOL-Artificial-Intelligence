import { router } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ScanHistoryItem, type HistoryPerspective } from '@/components/scan/scan-history-item';
import { ThemedText } from '@/components/themed-text';
import { ChipGroup } from '@/components/ui/chip';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ScanHistory, ScanStatus } from '@/types';
import { daysAgo } from '@/utils/format';

type StatusFilter = 'semua' | ScanStatus;
type DateFilter = 'semua' | 'hari-ini' | '7-hari' | '30-hari';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'semua', label: 'Semua status' },
  { value: 'normal', label: 'Normal' },
  { value: 'lelah', label: 'Lelah' },
  { value: 'mabuk', label: 'Mabuk' },
];

const DATE_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: 'semua', label: 'Semua waktu' },
  { value: 'hari-ini', label: 'Hari ini' },
  { value: '7-hari', label: '7 hari' },
  { value: '30-hari', label: '30 hari' },
];

const MAX_DAYS: Record<DateFilter, number> = {
  semua: Infinity,
  'hari-ini': 0,
  '7-hari': 6,
  '30-hari': 29,
};

type HistoryListProps = {
  items?: ScanHistory[];
  loading: boolean;
  error?: Error;
  perspective: HistoryPerspective;
  /** Tampilkan search + filter tanggal & status (khusus petugas). */
  filterable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onRetry?: () => void;
  /** Elemen di atas list (mis. ringkasan). */
  header?: ReactElement;
};

/** List riwayat pemeriksaan + (opsional) search & filter. Dipakai petugas dan user. */
export function HistoryList({
  items,
  loading,
  error,
  perspective,
  filterable = false,
  refreshing = false,
  onRefresh,
  onRetry,
  header,
}: HistoryListProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('semua');
  const [date, setDate] = useState<DateFilter>('semua');

  const q = query.trim().toLowerCase();
  const filtered = (items ?? []).filter((item) => {
    if (status !== 'semua' && item.status !== status) return false;
    if (daysAgo(item.createdAt) > MAX_DAYS[date]) return false;
    if (q && !item.citizen.name.toLowerCase().includes(q) && !item.citizen.nik.includes(q)) return false;
    return true;
  });
  const isFiltering = q !== '' || status !== 'semua' || date !== 'semua';

  const listHeader = (
    <View style={styles.header}>
      {header}
      {filterable && (
        <View style={styles.filters}>
          <TextField
            icon="search"
            placeholder="Cari nama atau NIK peserta"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          <ChipGroup options={DATE_OPTIONS} value={date} onChange={setDate} />
          <ChipGroup options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        </View>
      )}
      {!loading && !error && (
        <ThemedText type="caption" themeColor="textSecondary">
          {filtered.length} pemeriksaan
        </ThemedText>
      )}
    </View>
  );

  return (
    <FlatList
      data={loading || error ? [] : filtered}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <ScanHistoryItem
          item={item}
          perspective={perspective}
          onPress={() => router.push({ pathname: '/pemeriksaan/[id]', params: { id: item.id } })}
        />
      )}
      ItemSeparatorComponent={() => (
        <View style={[styles.separator, { backgroundColor: theme.border }]} />
      )}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={
        loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error.message} onRetry={onRetry} />
        ) : (
          <EmptyState
            icon={isFiltering ? 'search' : 'history'}
            title={isFiltering ? 'Tidak ada hasil' : 'Belum ada pemeriksaan'}
            description={
              isFiltering
                ? 'Coba ubah kata kunci atau filter.'
                : perspective === 'petugas'
                  ? 'Pemeriksaan yang kamu lakukan akan muncul di sini.'
                  : 'Riwayat pemeriksaan oleh petugas akan muncul di sini.'
            }
          />
        )
      }
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        ) : undefined
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={styles.list}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
  },
  header: {
    gap: Spacing.three,
    paddingBottom: Spacing.one,
  },
  filters: {
    gap: Spacing.two + 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 44 + Spacing.three,
  },
});
