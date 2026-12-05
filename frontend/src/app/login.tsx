import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandLogo } from '@/components/brand';
import { NfcTapAnimation } from '@/components/scan/nfc-tap-animation';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { APP_NAME } from '@/constants/app';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useNfcReader } from '@/hooks/use-nfc-reader';
import { loginCitizenByNfc, loginCitizenByNik, loginOfficer } from '@/services/api';
import { DEMO_PASSWORD } from '@/services/mock-data';

type Role = 'user' | 'petugas';

export default function LoginScreen() {
  const { session } = useAuth();
  const [role, setRole] = useState<Role>('user');

  if (session) return <Redirect href="/" />;

  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
      <View style={styles.brand}>
        <BrandLogo size={64} />
        <ThemedText type="display">{APP_NAME}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Masuk untuk melihat atau melakukan pemeriksaan
        </ThemedText>
      </View>

      <SegmentedControl<Role>
        value={role}
        onChange={setRole}
        options={[
          { value: 'user', label: 'Peserta', icon: 'idCard' },
          { value: 'petugas', label: 'Petugas', icon: 'shield' },
        ]}
      />

      {role === 'petugas' ? <OfficerLoginForm /> : <CitizenLoginForm />}

      {__DEV__ && <DemoHint />}
    </Screen>
  );
}

function OfficerLoginForm() {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!identifier.trim() || !password) {
      setError('Email/NIP dan password wajib diisi.');
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const officer = await loginOfficer(identifier, password);
      signIn({ role: 'petugas', officer });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal masuk.');
      setLoading(false);
    }
  };

  return (
    <View style={styles.form}>
      <TextField
        label="Email atau NIP"
        icon="mail"
        placeholder="nama@instansi.go.id"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={identifier}
        onChangeText={setIdentifier}
      />
      <TextField
        label="Password"
        icon="lock"
        placeholder="••••••••"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
        error={error}
      />
      <Button title="Masuk sebagai Petugas" size="lg" loading={loading} onPress={submit} />
      <View style={styles.note}>
        <Icon name="info" size={14} color="textSecondary" />
        <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
          Akun petugas dibuat oleh admin. Hubungi admin jika belum punya akun.
        </ThemedText>
      </View>
    </View>
  );
}

function CitizenLoginForm() {
  const { signIn } = useAuth();
  const nfc = useNfcReader();
  const [mode, setMode] = useState<'nfc' | 'nik'>('nfc');
  const [nik, setNik] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const tapKtp = async () => {
    setError(undefined);
    try {
      const uid = await nfc.read();
      setLoading(true);
      const citizen = await loginCitizenByNfc(uid);
      signIn({ role: 'user', citizen });
    } catch (e) {
      nfc.setStatus('error');
      setError(e instanceof Error ? e.message : 'Gagal membaca e-KTP.');
      setLoading(false);
    }
  };

  const submitNik = async () => {
    if (!/^\d{16}$/.test(nik)) {
      setError('NIK harus 16 digit angka.');
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const citizen = await loginCitizenByNik(nik);
      signIn({ role: 'user', citizen });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal masuk.');
      setLoading(false);
    }
  };

  const switchMode = (next: 'nfc' | 'nik') => {
    nfc.cancel();
    setError(undefined);
    setMode(next);
  };

  if (mode === 'nik') {
    return (
      <View style={styles.form}>
        <TextField
          label="Nomor Induk Kependudukan (NIK)"
          icon="idCard"
          placeholder="16 digit NIK sesuai e-KTP"
          keyboardType="number-pad"
          maxLength={16}
          value={nik}
          onChangeText={(t) => setNik(t.replace(/\D/g, ''))}
          onSubmitEditing={submitNik}
          error={error}
          hint={`${nik.length}/16 digit`}
        />
        <Button title="Masuk dengan NIK" size="lg" loading={loading} onPress={submitNik} />
        <Button title="Pakai Tap e-KTP (NFC)" variant="ghost" icon="nfc" onPress={() => switchMode('nfc')} />
        <RegisterLink />
      </View>
    );
  }

  const scanning = nfc.status === 'scanning' || loading;

  return (
    <View style={styles.form}>
      <Card variant="filled" style={styles.nfcCard}>
        <NfcTapAnimation active={scanning} size={170} />
        <ThemedText type="heading" style={styles.center}>
          {scanning ? 'Membaca e-KTP...' : 'Tap e-KTP untuk masuk'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {scanning
            ? 'Tahan kartu tetap menempel di belakang HP.'
            : 'Tempelkan e-KTP ke bagian belakang HP kamu. Akun otomatis terhubung.'}
        </ThemedText>
        {error && (
          <ThemedText type="small" themeColor="danger" style={styles.center}>
            {error}
          </ThemedText>
        )}
      </Card>
      {scanning ? (
        <Button title="Batal" variant="outline" disabled={loading} onPress={() => nfc.cancel()} />
      ) : (
        <Button title="Mulai Baca e-KTP" icon="nfc" size="lg" onPress={tapKtp} />
      )}
      <Button
        title="HP tidak support NFC? Masuk pakai NIK"
        variant="ghost"
        size="sm"
        onPress={() => switchMode('nik')}
      />
      <RegisterLink />
    </View>
  );
}

function RegisterLink() {
  return (
    <View style={styles.registerRow}>
      <ThemedText type="small" themeColor="textSecondary">
        Belum punya akun?
      </ThemedText>
      <Link href="/register" asChild>
        <Pressable hitSlop={8}>
          <ThemedText type="smallBold" themeColor="primary">
            Daftar sekarang
          </ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

function DemoHint() {
  return (
    <Card variant="tinted" tint="warningSoft" style={styles.demo}>
      <ThemedText type="caption" themeColor="warning" style={styles.demoTitle}>
        MODE DEMO (data dummy)
      </ThemedText>
      <ThemedText type="caption">Petugas: petugas@demo.id / {DEMO_PASSWORD}</ThemedText>
      <ThemedText type="caption">Peserta NIK: 3171012345670001</ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.five,
    gap: Spacing.four,
  },
  brand: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  form: {
    gap: Spacing.three,
  },
  nfcCard: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.four,
  },
  note: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  flex: {
    flex: 1,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  demo: {
    gap: 2,
  },
  demoTitle: {
    fontWeight: 700,
  },
});
