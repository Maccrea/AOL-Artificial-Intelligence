import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { GaitMetrics } from '@/types';

type Metric = {
  icon: IconName;
  label: string;
  value: string;
  /** 0-1, untuk bar kecil. Kosongkan kalau tidak perlu bar. */
  ratio?: number;
  color: ThemeColor;
};

function toneFor(score: number): ThemeColor {
  if (score >= 80) return 'success';
  if (score >= 60) return 'warning';
  return 'danger';
}

function metricsList(m: GaitMetrics): Metric[] {
  return [
    {
      icon: 'walk',
      label: 'Kestabilan langkah',
      value: `${m.stepStability}%`,
      ratio: m.stepStability / 100,
      color: toneFor(m.stepStability),
    },
    {
      icon: 'sensor',
      label: 'Simetri langkah',
      value: `${m.symmetry}%`,
      ratio: m.symmetry / 100,
      color: toneFor(m.symmetry),
    },
    {
      icon: 'pulse',
      label: 'Ritme (cadence)',
      value: `${m.cadence} langkah/mnt`,
      color: 'primary',
    },
    {
      icon: 'warning',
      label: 'Indeks goyangan',
      value: m.swayIndex.toFixed(2),
      ratio: m.swayIndex,
      color: toneFor(100 - m.swayIndex * 100),
    },
  ];
}

/** Grid 2x2 metrik gerakan (kestabilan, simetri, cadence, goyangan). */
export function MetricGrid({ metrics }: { metrics: GaitMetrics }) {
  const theme = useTheme();
  return (
    <View style={styles.grid}>
      {metricsList(metrics).map((m) => (
        <View key={m.label} style={[styles.tile, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.labelRow}>
            <Icon name={m.icon} size={14} color="textSecondary" />
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.flex}>
              {m.label}
            </ThemedText>
          </View>
          <ThemedText type="heading" themeColor={m.ratio === undefined ? 'text' : m.color}>
            {m.value}
          </ThemedText>
          {m.ratio !== undefined && <ProgressBar value={m.ratio} color={m.color} height={4} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: Spacing.three,
    borderRadius: Radius.md,
    gap: Spacing.one + 2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  flex: {
    flex: 1,
  },
});
