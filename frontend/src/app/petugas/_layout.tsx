import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/context/auth';
import { ScanFlowProvider } from '@/context/scan-flow';

/** Semua halaman /petugas/* hanya bisa dibuka oleh role petugas. */
export default function PetugasLayout() {
  const { session } = useAuth();
  if (session?.role !== 'petugas') return <Redirect href="/login" />;

  return (
    <ScanFlowProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="scan/identifikasi" />
        {/* Saat merekam, swipe-back dimatikan supaya tidak terpotong tidak sengaja. */}
        <Stack.Screen name="scan/rekam" options={{ gestureEnabled: false }} />
        <Stack.Screen name="scan/hasil" options={{ gestureEnabled: false }} />
      </Stack>
    </ScanFlowProvider>
  );
}
