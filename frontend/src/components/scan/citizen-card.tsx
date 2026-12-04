import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { StatusBadge } from '@/components/ui/status-badge';
import { Spacing } from '@/constants/theme';
import type { Citizen, ScanHistory } from '@/types';
import { formatDate, maskNik } from '@/utils/format';

type CitizenCardProps = {
  citizen: Citizen;
  /** Pemeriksaan terakhir peserta (kalau ada). */
  lastScan?: ScanHistory | null;
};

/** Profil singkat peserta untuk konfirmasi petugas setelah tap e-KTP. */
export function CitizenCard({ citizen, lastScan }: CitizenCardProps) {
  return (
    <Card variant="outlined" style={styles.card}>
      <View style={styles.top}>
        <Avatar name={citizen.name} size={56} ringColor="primary" />
        <View style={styles.flex}>
          <ThemedText type="heading">{citizen.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            NIK {maskNik(citizen.nik)}
          </ThemedText>
        </View>
        <Icon name="shield" size={22} color="success" />
      </View>
      <View style={styles.divider} />
      <View style={styles.lastRow}>
        <ThemedText type="small" themeColor="textSecondary">
          Status terakhir
        </ThemedText>
        {lastScan ? (
          <View style={styles.lastValue}>
            <StatusBadge status={lastScan.status} />
            <ThemedText type="caption" themeColor="textSecondary">
              {formatDate(lastScan.createdAt)}
            </ThemedText>
          </View>
        ) : (
          <ThemedText type="smallBold">Belum pernah diperiksa</ThemedText>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(127,127,127,0.3)',
  },
  lastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lastValue: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
