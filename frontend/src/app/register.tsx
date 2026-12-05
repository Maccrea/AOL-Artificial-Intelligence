import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useNfcReader } from '@/hooks/use-nfc-reader';
import { registerCitizen } from '@/services/api';

/** Daftar akun peserta: tap e-KTP (opsional) + NIK + nama. */
export default function RegisterScreen() {
  const { session, signIn } = useAuth();
  const nfc = useNfcReader();
  const [nfcUid, setNfcUid] = useState<string>();
  const [nik, setNik] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<{ nik?: string; name?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  if (session) return <Redirect href="/" />;

  const linkKtp = async () => {
    const uid = await nfc.read();
    setNfcUid(uid);
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!/^\d{16}$/.test(nik)) next.nik = 'NIK harus 16 digit angka.';
    if (name.trim().length < 3) next.name = 'Nama minimal 3 huruf.';
    setErrors(next);
    if (next.nik || next.name) return;

    setLoading(true);
    try {
      const citizen = await registerCitizen({ nik, name, nfcUid });
      signIn({ role: 'user', citizen });
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Gagal mendaftar.' });
      setLoading(false);
    }
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <AppHeader
          title="Daftar Peserta"
          subtitle="Hubungkan akun dengan e-KTP kamu"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
        />
      }
      footer={<Button title="Daftar & Masuk" size="lg" loading={loading} onPress={submit} />}>
      <Card variant={nfcUid ? 'tinted' : 'filled'} tint="successSoft" style={styles.nfcCard}>
        <View style={styles.nfcRow}>
          <Icon name={nfcUid ? 'checkCircle' : 'nfc'} size={28} color={nfcUid ? 'success' : 'primary'} />
          <View style={styles.flex}>
            <ThemedText type="defaultBold">
              {nfcUid ? 'e-KTP terhubung' : 'Hubungkan e-KTP (disarankan)'}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {nfcUid
                ? `UID chip: ${nfcUid}`
                : 'Supaya bisa login cukup dengan tap e-KTP. Bisa dilewati kalau HP tidak support NFC.'}
            </ThemedText>
          </View>
        </View>
        {!nfcUid && (
          <Button
            title={nfc.status === 'scanning' ? 'Tempelkan e-KTP...' : 'Tap e-KTP'}
            icon="nfc"
            variant="secondary"
            size="sm"
            loading={nfc.status === 'scanning'}
            onPress={linkKtp}
          />
        )}
      </Card>

      <View style={styles.form}>
        <TextField
          label="NIK"
          icon="idCard"
          placeholder="16 digit NIK sesuai e-KTP"
          keyboardType="number-pad"
          maxLength={16}
          value={nik}
          onChangeText={(t) => setNik(t.replace(/\D/g, ''))}
          error={errors.nik}
          hint={`${nik.length}/16 digit`}
        />
        <TextField
          label="Nama lengkap"
          icon="user"
          placeholder="Sesuai e-KTP"
          autoCapitalize="words"
          value={name}
          onChangeText={setName}
          error={errors.name}
        />
        {errors.form && (
          <ThemedText type="small" themeColor="danger">
            {errors.form}
          </ThemedText>
        )}
      </View>

      <View style={styles.note}>
        <Icon name="shield" size={14} color="textSecondary" />
        <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
          Data e-KTP hanya dipakai untuk mencocokkan riwayat pemeriksaan kamu.
        </ThemedText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  nfcCard: {
    gap: Spacing.three,
  },
  nfcRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
  form: {
    gap: Spacing.three,
  },
  note: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
