import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { LineChart, type ChartSeries } from '@/components/ui/line-chart';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { MotionSample } from '@/types';

type SensorChartCardProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  series: ChartSeries[];
  height?: number;
  /** Tampilkan titik "LIVE" berkedip di pojok kanan. */
  live?: boolean;
};

/** Kartu grafik sensor (accelerometer / gyroscope). */
export function SensorChartCard({ title, subtitle, icon = 'pulse', series, height = 110, live = false }: SensorChartCardProps) {
  const theme = useTheme();
  return (
    <Card variant="outlined" style={styles.card}>
      <View style={styles.header}>
        <Icon name={icon} size={18} color="textSecondary" />
        <View style={styles.flex}>
          <ThemedText type="smallBold">{title}</ThemedText>
          {subtitle && (
            <ThemedText type="caption" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          )}
        </View>
        {live && (
          <View style={[styles.live, { backgroundColor: theme.dangerSoft }]}>
            <View style={[styles.liveDot, { backgroundColor: theme.danger }]} />
            <ThemedText type="caption" themeColor="danger" style={styles.liveText}>
              LIVE
            </ThemedText>
          </View>
        )}
      </View>
      <LineChart series={series} height={height} />
    </Card>
  );
}

/** Ubah sampel sensor jadi 3 seri X/Y/Z untuk LineChart (ambil `window` sampel terakhir). */
export function useAxisSeries(samples: MotionSample[], kind: 'accel' | 'gyro', window = 60): ChartSeries[] {
  const theme = useTheme();
  const last = samples.slice(-window);
  const pick = (key: keyof MotionSample) => last.map((s) => s[key]);
  return kind === 'accel'
    ? [
        { label: 'X', color: theme.chart1, data: pick('ax') },
        { label: 'Y', color: theme.chart2, data: pick('ay') },
        { label: 'Z', color: theme.chart3, data: pick('az') },
      ]
    : [
        { label: 'X', color: theme.chart1, data: pick('gx') },
        { label: 'Y', color: theme.chart2, data: pick('gy') },
        { label: 'Z', color: theme.chart3, data: pick('gz') },
      ];
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontWeight: 700,
  },
});
