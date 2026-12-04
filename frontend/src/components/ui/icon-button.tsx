import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = Omit<PressableProps, 'children'> & {
  icon: IconName;
  accessibilityLabel: string;
  size?: number;
  color?: ThemeColor;
  /** Beri latar abu-abu bulat. */
  filled?: boolean;
};

export function IconButton({
  icon,
  size = 22,
  color = 'text',
  filled = false,
  style,
  ...rest
}: IconButtonProps) {
  const theme = useTheme();
  const box = size + 18;
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      style={(state) => [
        styles.base,
        { width: box, height: box },
        filled && { backgroundColor: theme.backgroundElement },
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}>
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
