import { Redirect } from 'expo-router';

import { useAuth } from '@/context/auth';

/** Titik masuk: arahkan ke halaman sesuai sesi & role. */
export default function Index() {
  const { session } = useAuth();
  if (!session) return <Redirect href="/login" />;
  return <Redirect href={session.role === 'petugas' ? '/petugas' : '/user'} />;
}
