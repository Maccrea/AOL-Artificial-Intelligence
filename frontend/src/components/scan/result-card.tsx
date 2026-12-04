import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { ProgressBar } from '@/components/ui/progress-bar';
import { STATUS_META } from '@/constants/app';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ScanStatus } from '@/types';
import { formatPercent } from '@/utils/format';

type ResultCardProps = {
  status: ScanStatus;
  /** 0-1 */
  confidence: number;
  /** Teks kecil di atas status, mis. "Hasil Analisis AI" atau "Status Terakhir". */
  eyebrow?: string;
  /** Teks kecil di bawah (mis. tanggal). */
  footnote?: string;
  onPress?: () => void;
};

/** Kartu besar hasil klasifikasi AI (Normal / Lelah / Mabuk) + confidence score. */
export function ResultCard({ status, confidence, eyebrow = 'Hasil Analisis AI', footnote, onPress }: ResultCardProps) {
  const theme = useTheme();
  const meta = STATUS_META[status];

  return (
    <Card variant="tinted" tint={meta.soft} onPress={onPress} style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.iconCircle, { backgroundColor: theme[meta.color] }]}>
          <Icon name={meta.icon} size={28} color="onPrimary" />
        </View>
        <View style={styles.flex}>
          <ThemedText type="caption" themeColor={meta.color} style={styles.eyebrow}>
            {eyebrow.toUpperCase()}
          </ThemedText>
          <ThemedText type="display" themeColor={meta.color}>
            {meta.label}
          </ThemedText>
        </View>
        {onPress && <Icon name="chevronRight" size={18} color={meta.color} />}
      </View>

      <ThemedText type="small" themeColor="text">
        {meta.description}
      </ThemedText>

      <View style={styles.confidence}>
        <View style={styles.confidenceLabel}>
          <ThemedText type="caption" themeColor="textSecondary">
            Confidence score
          </ThemedText>
          <ThemedText type="smallBold" themeColor={meta.color}>
            {formatPercent(confidence)}
          </ThemedText>
        </View>
        <ProgressBar value={confidence} color={meta.color} />
      </View>

      {footnote && (
        <ThemedText type="caption" themeColor="textSecondary">
          {footnote}
        </ThemedText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    padding: Spacing.four,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  eyebrow: {
    fontWeight: 700,
    letterSpacing: 0.8,
  },
  confidence: {
    gap: Spacing.one + 2,
  },
  confidenceLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
