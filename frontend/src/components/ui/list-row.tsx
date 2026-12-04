import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ListRowProps = {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
};

/** Baris info / menu (dipakai di profil & detail). */
export function ListRow({ icon, label, value, onPress, destructive = false }: ListRowProps) {
  const theme = useTheme();
  const content = (
    <>
      <View
        style={[
          styles.iconBox,
          { backgroundColor: destructive ? theme.dangerSoft : theme.backgroundElement },
        ]}>
        <Icon name={icon} size={18} color={destructive ? 'danger' : 'textSecondary'} />
      </View>
      <View style={styles.text}>
        <ThemedText
          type={value ? 'caption' : 'defaultBold'}
          themeColor={destructive ? 'danger' : value ? 'textSecondary' : 'text'}>
          {label}
        </ThemedText>
        {value && <ThemedText type="defaultBold">{value}</ThemedText>}
      </View>
      {onPress && !destructive && <Icon name="chevronRight" size={16} color="textMuted" />}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.6,
  },
});
