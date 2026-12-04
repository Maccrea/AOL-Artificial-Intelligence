import type { Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TabItem = {
  /** Nama unik tab. */
  name: string;
  /** Route tujuan, mis. '/petugas/riwayat'. */
  href: Href;
  label: string;
  icon: IconName;
  /** Ikon saat aktif (versi "fill" seperti Instagram). Default = icon. */
  activeIcon?: IconName;
};

export type TabAction = {
  icon: IconName;
  label: string;
  onPress: () => void;
};

type BottomTabsProps = {
  tabs: TabItem[];
  /** Tombol aksi menonjol di tengah (seperti tombol "+" Instagram). Opsional. */
  action?: TabAction;
  /** Tampilkan teks di bawah ikon. Instagram tidak pakai label, default false. */
  showLabels?: boolean;
};

/**
 * Bottom navigation bar reusable ala Instagram.
 * Cukup kirim daftar tab dari _layout.tsx tiap role:
 *
 *   <BottomTabs tabs={[{ name: 'home', href: '/user', label: 'Beranda', icon: 'home' }, ...]} />
 */
export function BottomTabs({ tabs, action, showLabels = false }: BottomTabsProps) {
  // Tombol aksi diletakkan di tengah deretan tab.
  const actionIndex = Math.ceil(tabs.length / 2);

  // Penting: setiap <TabTrigger> harus jadi anak langsung <TabBar> (di dalam <TabList asChild>),
  // karena expo-router/ui hanya mencari trigger di level itu.
  const items: ReactNode[] = [];
  tabs.forEach((tab, i) => {
    if (action && i === actionIndex) items.push(<ActionButton key="__action" {...action} />);
    items.push(
      <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
        <TabButton
          icon={tab.icon}
          activeIcon={tab.activeIcon ?? tab.icon}
          label={tab.label}
          showLabel={showLabels}
        />
      </TabTrigger>
    );
  });
  if (action && actionIndex >= tabs.length) items.push(<ActionButton key="__action" {...action} />);

  return (
    <Tabs>
      <TabSlot style={styles.flex} />
      <TabList asChild>
        <TabBar>{items}</TabBar>
      </TabList>
    </Tabs>
  );
}

function TabBar({ children, style: _style, ...props }: ViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      {...props}
      style={[
        styles.bar,
        {
          backgroundColor: theme.background,
          borderTopColor: theme.border,
          paddingBottom: Math.max(insets.bottom, Spacing.two),
        },
      ]}>
      <View style={styles.barInner}>{children}</View>
    </View>
  );
}

type TabButtonProps = TabTriggerSlotProps & {
  icon: IconName;
  activeIcon: IconName;
  label: string;
  showLabel: boolean;
};

function TabButton({ icon, activeIcon, label, showLabel, isFocused, children: _children, ...props }: TabButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      <Icon
        name={isFocused ? activeIcon : icon}
        size={26}
        color={isFocused ? 'text' : 'textSecondary'}
      />
      {showLabel ? (
        <ThemedText
          type="caption"
          themeColor={isFocused ? 'text' : 'textSecondary'}
          style={isFocused && styles.labelActive}>
          {label}
        </ThemedText>
      ) : (
        <IndicatorDot visible={!!isFocused} />
      )}
    </Pressable>
  );
}

function IndicatorDot({ visible }: { visible: boolean }) {
  const theme = useTheme();
  return <View style={[styles.dot, { backgroundColor: visible ? theme.text : 'transparent' }]} />;
}

function ActionButton({ icon, label, onPress }: TabAction) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      <View style={[styles.actionBox, { borderColor: theme.text }]}>
        <Icon name={icon} size={22} color="text" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.two,
  },
  barInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 44,
  },
  pressed: {
    opacity: 0.5,
  },
  labelActive: {
    fontWeight: 700,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  actionBox: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
