import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconButton } from '@/components/ui/icon-button';
import { MaxContentWidth, Spacing } from '@/constants/theme';

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  /** Tampilkan tombol kembali (←). */
  onBack?: () => void;
  /** Tampilkan tombol tutup (×), untuk modal. */
  onClose?: () => void;
  /** Elemen di sisi kanan (ikon aksi, avatar, dll). */
  right?: ReactNode;
  /** Judul besar & tebal ala Instagram (untuk halaman utama tab). */
  large?: boolean;
};

/** Header halaman. `large` untuk halaman tab, biasa untuk halaman detail/flow. */
export function AppHeader({ title, subtitle, onBack, onClose, right, large = false }: AppHeaderProps) {
  return (
    <View style={styles.container}>
      {onBack && <IconButton icon="chevronLeft" accessibilityLabel="Kembali" onPress={onBack} />}
      <View style={styles.titles}>
        <ThemedText type={large ? 'title' : 'heading'} numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        )}
      </View>
      {right}
      {onClose && <IconButton icon="close" accessibilityLabel="Tutup" filled size={18} onPress={onClose} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    minHeight: 56,
  },
  titles: {
    flex: 1,
  },
});
