import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/utils/format';

type AvatarProps = {
  name: string;
  size?: number;
  /** Cincin berwarna di sekeliling avatar (mirip story Instagram). */
  ringColor?: ThemeColor;
};

export function Avatar({ name, size = 44, ringColor }: AvatarProps) {
  const theme = useTheme();
  const avatar = (
    <View
      style={[
        styles.circle,
        { width: size, height: size, backgroundColor: theme.primarySoft },
      ]}>
      <ThemedText themeColor="primary" style={{ fontSize: size * 0.36, fontWeight: 700 }}>
        {initials(name)}
      </ThemedText>
    </View>
  );

  if (!ringColor) return avatar;

  return (
    <View
      style={[
        styles.circle,
        styles.ring,
        { width: size + 8, height: size + 8, borderColor: theme[ringColor] },
      ]}>
      {avatar}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    borderWidth: 2,
  },
});
