import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GaitPulseAnimationProps = {
  active?: boolean;
  magnitude?: number;
  remainingSeconds?: number;
  size?: number;
};

export function GaitPulseAnimation({
  active = false,
  magnitude = 0,
  remainingSeconds = 30,
  size = 210,
}: GaitPulseAnimationProps) {
  const theme = useTheme();
  const coreScale = useSharedValue(1);
  const accentColor = active ? theme.danger : theme.primary;

  useEffect(() => {
    if (!active) {
      coreScale.value = withRepeat(
        withTiming(1.06, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
      return;
    }

    const boost = Math.min(0.28, magnitude * 0.08);
    coreScale.value = withSpring(1 + boost, { damping: 10, stiffness: 180 });
  }, [active, magnitude, coreScale]);

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: coreScale.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {[0, 1, 2].map((i) => (
        <GaitRing key={i} index={i} size={size} color={accentColor} fast={active} />
      ))}

      <Animated.View
        style={[
          styles.core,
          {
            width: size * 0.48,
            height: size * 0.48,
            backgroundColor: accentColor,
            shadowColor: accentColor,
          },
          coreStyle,
        ]}>
        <Icon name="walk" size={size * 0.19} color="onPrimary" />
        {active ? (
          <ThemedText type="heading" themeColor="onPrimary" style={styles.counter}>
            {Math.max(0, Math.ceil(remainingSeconds))}s
          </ThemedText>
        ) : (
          <ThemedText type="caption" themeColor="onPrimary" style={styles.readyLabel}>
            SIAP
          </ThemedText>
        )}
      </Animated.View>
    </View>
  );
}

function GaitRing({
  index,
  size,
  color,
  fast,
}: {
  index: number;
  size: number;
  color: string;
  fast: boolean;
}) {
  const progress = useSharedValue(0);
  const duration = fast ? 1400 : 2800;

  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      index * (duration / 3),
      withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.cubic) }), -1, false)
    );
  }, [progress, index, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.48 * (1 - progress.value),
    transform: [{ scale: 0.46 + progress.value * 0.54 }],
  }));

  return (
    <Animated.View
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderColor: color,
          backgroundColor: `${color}12`,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  ring: {
    position: 'absolute',
    borderRadius: Radius.full,
    borderWidth: 2,
  },
  core: {
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    elevation: 6,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  counter: {
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  readyLabel: {
    fontWeight: '700',
    letterSpacing: 1.2,
    opacity: 0.9,
  },
});