import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StepIndicatorProps = {
  steps: string[];
  /** index step aktif, mulai dari 0 */
  current: number;
};

/** Penanda langkah: ▬▬ ▬▬ ▬▬ + "Langkah 2 dari 3 · Perekaman". */
export function StepIndicator({ steps, current }: StepIndicatorProps) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <View style={styles.bars}>
        {steps.map((step, i) => (
          <View
            key={step}
            style={[styles.bar, { backgroundColor: i <= current ? theme.primary : theme.backgroundSelected }]}
          />
        ))}
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        Langkah {current + 1} dari {steps.length} · {steps[current]}
      </ThemedText>
    </View>
  );
}

export const SCAN_STEPS = ['Identifikasi', 'Perekaman', 'Hasil'];

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  bars: {
    flexDirection: 'row',
    gap: Spacing.one + 2,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: Radius.full,
  },
});
