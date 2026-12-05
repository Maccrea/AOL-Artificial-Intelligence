import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { APP_NAME } from '@/constants/app';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Logo aplikasi (ikon langkah di kotak biru). */
export function BrandLogo({ size = 64 }: { size?: number }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.logo,
        { width: size, height: size, borderRadius: size * 0.28, backgroundColor: theme.primary },
      ]}>
      <Icon name="walk" size={size * 0.55} color="onPrimary" />
    </View>
  );
}

/** Splash screen: tampil selama aplikasi mengecek sesi login lokal. */
export function SplashView() {
  const theme = useTheme();
  return (
    <View
      style={[styles.splash, { backgroundColor: theme.primary }]}
      onLayout={() => {
        SplashScreen.hideAsync().catch(() => {});
      }}>
      <Animated.View entering={FadeIn.duration(500)} style={styles.center}>
        <View style={[styles.logoOnBlue, { backgroundColor: theme.onPrimary }]}>
          <Icon name="walk" size={48} color="primary" />
        </View>
        <ThemedText type="display" themeColor="onPrimary">
          {APP_NAME}
        </ThemedText>
        <ThemedText type="small" themeColor="onPrimary" style={styles.tagline}>
          Pemeriksaan kondisi berbasis pola langkah
        </ThemedText>
      </Animated.View>
      <View style={styles.bottom}>
        <ActivityIndicator color={theme.onPrimary} />
        <ThemedText type="caption" themeColor="onPrimary" style={styles.tagline}>
          Memeriksa sesi login...
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  logoOnBlue: {
    width: 88,
    height: 88,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  tagline: {
    opacity: 0.85,
  },
  bottom: {
    position: 'absolute',
    bottom: Spacing.six,
    alignItems: 'center',
    gap: Spacing.two,
  },
});
