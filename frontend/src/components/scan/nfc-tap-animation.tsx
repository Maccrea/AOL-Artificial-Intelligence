import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type NfcTapAnimationProps = {
  /** Gelombang berdenyut lebih cepat saat sedang membaca. */
  active?: boolean;
  size?: number;
};

/** Ilustrasi HP + e-KTP yang ditempelkan ke belakang HP, dengan gelombang NFC berdenyut. */
export function NfcTapAnimation({ active = false, size = 200 }: NfcTapAnimationProps) {
  const theme = useTheme();
  const card = useSharedValue(0);

  useEffect(() => {
    // Kartu bergerak mendekat ke HP lalu menjauh, berulang.
    card.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
          withDelay(700, withTiming(0, { duration: 700, easing: Easing.in(Easing.cubic) }))
        ),
        -1
      )
    );
  }, [card]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: (1 - card.get()) * size * 0.28 },
      { translateY: (1 - card.get()) * size * 0.12 },
      { rotate: `${-12 + card.get() * 12}deg` },
    ],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {[0, 1, 2].map((i) => (
        <PulseRing key={i} index={i} size={size} color={theme.primary} fast={active} />
      ))}

      <View
        style={[
          styles.phone,
          {
            width: size * 0.36,
            height: size * 0.62,
            backgroundColor: theme.text,
            borderColor: theme.text,
          },
        ]}>
        <View style={[styles.screen, { backgroundColor: theme.background }]}>
          <Icon name="nfc" size={size * 0.12} color="primary" />
        </View>
      </View>

      <Animated.View
        style={[
          styles.card,
          { width: size * 0.42, height: size * 0.27, backgroundColor: theme.primary },
          cardStyle,
        ]}>
        <ThemedText type="caption" themeColor="onPrimary" style={styles.cardText}>
          e-KTP
        </ThemedText>
        <View style={[styles.chip, { backgroundColor: theme.chart3 }]} />
      </Animated.View>
    </View>
  );
}

function PulseRing({ index, size, color, fast }: { index: number; size: number; color: string; fast: boolean }) {
  const progress = useSharedValue(0);
  const duration = fast ? 1200 : 2400;

  useEffect(() => {
    progress.set(0);
    progress.set(
      withDelay(
        index * (duration / 3),
        withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.quad) }), -1, false)
      )
    );
  }, [progress, index, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - progress.get()),
    transform: [{ scale: 0.4 + progress.get() * 0.6 }],
  }));

  return (
    <Animated.View
      style={[
        styles.ring,
        { width: size, height: size, borderColor: color, backgroundColor: `${color}14` },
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
  phone: {
    borderRadius: 18,
    borderWidth: 4,
    overflow: 'hidden',
  },
  screen: {
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    bottom: '22%',
    right: '14%',
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
    boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
  },
  cardText: {
    fontWeight: 800,
    letterSpacing: 1,
  },
  chip: {
    width: 18,
    height: 14,
    borderRadius: 3,
  },
});
