import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { IconName } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { APP_NAME } from '@/constants/app';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';

type ProfileViewProps = {
  name: string;
  roleLabel: string;
  info: { icon: IconName; label: string; value: string }[];
};

/** Halaman Profil & Pengaturan. Dipakai petugas dan user, isinya dikirim lewat props. */
export function ProfileView({ name, roleLabel, info }: ProfileViewProps) {
  const { signOut } = useAuth();
  const [confirming, setConfirming] = useState(false);

  // Setelah session dihapus, _layout role otomatis redirect ke /login.
  const logout = () => signOut();

  return (
    <Screen header={<AppHeader title="Profil" large />}>
      <View style={styles.identity}>
        <Avatar name={name} size={84} ringColor="primary" />
        <ThemedText type="title" style={styles.center}>
          {name}
        </ThemedText>
        <View style={styles.rolePill}>
          <ThemedText type="caption" themeColor="primary" style={styles.roleText}>
            {roleLabel.toUpperCase()}
          </ThemedText>
        </View>
      </View>

      <Card variant="outlined" style={styles.card}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Informasi Akun
        </ThemedText>
        {info.map((row) => (
          <ListRow key={row.label} icon={row.icon} label={row.label} value={row.value} />
        ))}
      </Card>

      <Card variant="outlined" style={styles.card}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Pengaturan
        </ThemedText>
        <ListRow icon="settings" label="Preferensi aplikasi" onPress={() => {}} />
        <ListRow icon="info" label={`Tentang ${APP_NAME}`} onPress={() => {}} />
      </Card>

      {confirming ? (
        <Card variant="tinted" tint="dangerSoft" style={styles.card}>
          <ThemedText type="defaultBold">Keluar dari akun?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Kamu perlu login lagi untuk mengakses aplikasi.
          </ThemedText>
          <View style={styles.confirmRow}>
            <Button title="Batal" variant="outline" style={styles.flex} onPress={() => setConfirming(false)} />
            <Button title="Keluar" variant="danger" icon="logout" style={styles.flex} onPress={logout} />
          </View>
        </Card>
      ) : (
        <Button title="Keluar" variant="danger" icon="logout" onPress={() => setConfirming(true)} />
      )}

      <ThemedText type="caption" themeColor="textMuted" style={styles.center}>
        {APP_NAME} v1.0.0
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  rolePill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    backgroundColor: 'rgba(37,99,235,0.12)',
  },
  roleText: {
    fontWeight: 700,
    letterSpacing: 0.8,
  },
  card: {
    gap: Spacing.one,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
