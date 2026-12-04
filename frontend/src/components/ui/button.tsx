import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

const VARIANTS: Record<Variant, { bg: ThemeColor | 'transparent'; fg: ThemeColor; border?: ThemeColor }> = {
  primary: { bg: 'primary', fg: 'onPrimary' },
  secondary: { bg: 'backgroundElement', fg: 'text' },
  outline: { bg: 'transparent', fg: 'text', border: 'border' },
  ghost: { bg: 'transparent', fg: 'primary' },
  danger: { bg: 'dangerSoft', fg: 'danger' },
};

const SIZES: Record<Size, { height: number; paddingHorizontal: number; iconSize: number }> = {
  sm: { height: 36, paddingHorizontal: Spacing.three, iconSize: 16 },
  md: { height: 48, paddingHorizontal: Spacing.four, iconSize: 20 },
  lg: { height: 56, paddingHorizontal: Spacing.four, iconSize: 22 },
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const v = VARIANTS[variant];
  const s = SIZES[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          height: s.height,
          paddingHorizontal: s.paddingHorizontal,
          backgroundColor: v.bg === 'transparent' ? 'transparent' : theme[v.bg],
          borderColor: v.border ? theme[v.border] : 'transparent',
          borderWidth: v.border ? 1 : 0,
        },
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={theme[v.fg]} />
      ) : (
        <View style={styles.content}>
          {icon && <Icon name={icon} size={s.iconSize} color={v.fg} />}
          <ThemedText type={size === 'sm' ? 'smallBold' : 'defaultBold'} themeColor={v.fg}>
            {title}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.5,
  },
});
