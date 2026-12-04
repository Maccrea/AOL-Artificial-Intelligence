import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/context/auth';

/** Semua halaman /user/* hanya bisa dibuka oleh role user (peserta). */
export default function UserLayout() {
  const { session } = useAuth();
  if (session?.role !== 'user') return <Redirect href="/login" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
