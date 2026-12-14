import { Pressable, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = ViewProps & {
  variant?: 'filled' | 'outlined' | 'tinted';
  tint?: ThemeColor;
  padded?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const TINT_BORDER_MAP: Partial<Record<ThemeColor, ThemeColor>> = {
  primarySoft: 'primary',
  successSoft: 'success',
  warningSoft: 'warning',
  dangerSoft: 'danger',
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
  const accentBorderKey = TINT_BORDER_MAP[tint] ?? 'border';

  const cardStyle: StyleProp<ViewStyle> = [
    styles.base,
    padded && styles.padded,
    variant === 'filled' && {
      backgroundColor: theme.backgroundSelected,
      borderColor: theme.border,
      borderWidth: 1,
    },
    variant === 'outlined' && {
      backgroundColor: theme.backgroundElement,
      borderColor: theme.border,
      borderWidth: 1,
    },
    variant === 'tinted' && {
      backgroundColor: theme[tint],
      borderColor: `${theme[accentBorderKey]}40`,
      borderWidth: 1,
    },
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
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});