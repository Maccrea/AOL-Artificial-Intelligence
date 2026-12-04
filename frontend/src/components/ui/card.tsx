import { Pressable, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = ViewProps & {
  /** filled = latar abu-abu, outlined = garis tepi, tinted = pakai warna `tint`. */
  variant?: 'filled' | 'outlined' | 'tinted';
  tint?: ThemeColor;
  padded?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function Card({
  variant = 'outlined',
  tint = 'primarySoft',
  padded = true,
  onPress,
  style,
  children,
  ...rest
}: CardProps) {
  const theme = useTheme();
  const cardStyle: StyleProp<ViewStyle> = [
    styles.base,
    padded && styles.padded,
    variant === 'filled' && { backgroundColor: theme.backgroundElement },
    variant === 'outlined' && { backgroundColor: theme.background, borderColor: theme.border, borderWidth: 1 },
    variant === 'tinted' && { backgroundColor: theme[tint] },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.85,
  },
});
