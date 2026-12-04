import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icon';
import { StatusBadge } from '@/components/ui/status-badge';
import { Spacing } from '@/constants/theme';
import type { ScanHistory } from '@/types';
import { formatRelative, maskNik } from '@/utils/format';

export type HistoryPerspective = 'petugas' | 'user';

type ScanHistoryItemProps = {
  item: ScanHistory;
  /**
   * petugas -> yang ditonjolkan nama & NIK peserta.
   * user    -> yang ditonjolkan nama petugas & lokasi pos.
   */
  perspective: HistoryPerspective;
  onPress?: () => void;
};

/** Satu baris riwayat pemeriksaan. Dipakai di dashboard & halaman riwayat kedua role. */
export function ScanHistoryItem({ item, perspective, onPress }: ScanHistoryItemProps) {
  const isOfficerView = perspective === 'petugas';
  const title = isOfficerView ? item.citizen.name : item.location;
  const subtitle = isOfficerView ? `NIK ${maskNik(item.citizen.nik)}` : `Petugas: ${item.officer.name}`;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Avatar name={isOfficerView ? item.citizen.name : item.officer.name} size={44} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <ThemedText type="defaultBold" numberOfLines={1} style={styles.flex}>
            {title}
          </ThemedText>
          <StatusBadge status={item.status} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {subtitle}
        </ThemedText>
        <View style={styles.meta}>
          <Icon name="clock" size={12} color="textMuted" />
          <ThemedText type="caption" themeColor="textMuted">
            {formatRelative(item.createdAt)}
          </ThemedText>
          {isOfficerView && (
            <>
              <ThemedText type="caption" themeColor="textMuted">
                ·
              </ThemedText>
              <Icon name="location" size={12} color="textMuted" />
              <ThemedText type="caption" themeColor="textMuted" numberOfLines={1} style={styles.flex}>
                {item.location}
              </ThemedText>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.two + 4,
  },
  pressed: {
    opacity: 0.6,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
    flexShrink: 1,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: 2,
  },
});
