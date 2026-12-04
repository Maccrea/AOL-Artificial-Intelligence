import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChartSeries = {
  data: number[];
  color: string;
  label?: string;
};

type LineChartProps = {
  series: ChartSeries[];
  height?: number;
  /** Batas sumbu Y. Kalau kosong dihitung otomatis dari data. */
  min?: number;
  max?: number;
  showLegend?: boolean;
};

/**
 * Grafik garis ringan tanpa library tambahan (dibangun dari View yang diputar).
 * Cukup untuk ±100 titik per seri, misalnya gelombang sensor real-time.
 */
export function LineChart({ series, height = 120, min, max, showLegend = true }: LineChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const all = series.flatMap((s) => s.data);
  const lo = min ?? (all.length ? Math.min(...all) : 0);
  const hiRaw = max ?? (all.length ? Math.max(...all) : 1);
  const hi = hiRaw === lo ? lo + 1 : hiRaw;

  return (
    <View style={styles.container}>
      <View
        style={[styles.plot, { height }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {[0.25, 0.5, 0.75].map((g) => (
          <View key={g} style={[styles.grid, { top: height * g, backgroundColor: theme.border }]} />
        ))}
        {width > 0 &&
          series.map((s, si) => {
            const n = s.data.length;
            if (n < 2) return null;
            const step = width / (n - 1);
            const y = (v: number) => height - ((v - lo) / (hi - lo)) * height;
            return s.data.slice(1).map((v, i) => {
              const x1 = i * step;
              const y1 = y(s.data[i]);
              const x2 = (i + 1) * step;
              const y2 = y(v);
              const len = Math.hypot(x2 - x1, y2 - y1);
              const angle = Math.atan2(y2 - y1, x2 - x1);
              return (
                <View
                  key={`${si}-${i}`}
                  style={[
                    styles.segment,
                    {
                      width: len,
                      left: (x1 + x2) / 2 - len / 2,
                      top: (y1 + y2) / 2 - 1,
                      backgroundColor: s.color,
                      transform: [{ rotate: `${angle}rad` }],
                    },
                  ]}
                />
              );
            });
          })}
      </View>
      {showLegend && series.some((s) => s.label) && (
        <View style={styles.legend}>
          {series.map((s) =>
            s.label ? (
              <View key={s.label} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: s.color }]} />
                <ThemedText type="caption" themeColor="textSecondary">
                  {s.label}
                </ThemedText>
              </View>
            ) : null
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  plot: {
    width: '100%',
    overflow: 'hidden',
  },
  grid: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  segment: {
    position: 'absolute',
    height: 2,
    borderRadius: 1,
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
