import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import type { Session } from '@/types';

type AuthContextValue = {
  session: Session | null;
  /** true selama splash screen mengecek sesi lokal. */
  isLoading: boolean;
  signIn: (session: Session) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // TODO(api-fetch): baca sesi tersimpan (mis. supabase.auth.getSession() / SecureStore).
    // Sekarang hanya simulasi pengecekan supaya splash screen kelihatan.
    const timer = setTimeout(() => setIsLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthContext
      value={{
        session,
        isLoading,
        signIn: setSession,
        // TODO(api-fetch): panggil supabase.auth.signOut() + hapus sesi lokal.
        signOut: () => setSession(null),
      }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}

/** Shortcut untuk screen petugas (layout sudah menjamin role-nya petugas). */
export function useOfficer() {
  const { session } = useAuth();
  if (session?.role !== 'petugas') throw new Error('Screen ini khusus petugas');
  return session.officer;
}

/** Shortcut untuk screen peserta. */
export function useCitizen() {
  const { session } = useAuth();
  if (session?.role !== 'user') throw new Error('Screen ini khusus peserta');
  return session.citizen;
}
