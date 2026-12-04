import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { STATUS_META } from '@/constants/app';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ScanStatus } from '@/types';

type StatusBadgeProps = {
  status: ScanStatus;
  size?: 'sm' | 'md';
};

/** Badge hasil AI: Normal (hijau) / Lelah (kuning) / Mabuk (merah). */
export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const theme = useTheme();
  const meta = STATUS_META[status];
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        isSmall ? styles.sm : styles.md,
        { backgroundColor: theme[meta.soft] },
      ]}>
      <Icon name={meta.icon} size={isSmall ? 12 : 16} color={meta.color} />
      <ThemedText type={isSmall ? 'caption' : 'smallBold'} themeColor={meta.color} style={styles.label}>
        {meta.label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
  },
  sm: {
    gap: Spacing.one,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
  },
  md: {
    gap: Spacing.one + 2,
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.three,
  },
  label: {
    fontWeight: 700,
  },
});
