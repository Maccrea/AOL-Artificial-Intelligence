import { router } from 'expo-router';

import { BottomTabs } from '@/components/navigation/bottom-tabs';

/** Bottom tab petugas: Beranda · Riwayat · (+ Periksa) · Profil */
export default function PetugasTabsLayout() {
  return (
    <BottomTabs
      tabs={[
        { name: 'beranda', href: '/petugas', label: 'Beranda', icon: 'home', activeIcon: 'homeFill' },
        { name: 'riwayat', href: '/petugas/riwayat', label: 'Riwayat', icon: 'history' },
        { name: 'profil', href: '/petugas/profil', label: 'Profil', icon: 'profile', activeIcon: 'profileFill' },
      ]}
      action={{
        icon: 'add',
        label: 'Mulai pemeriksaan baru',
        onPress: () => router.push('/petugas/scan/identifikasi'),
      }}
    />
  );
}
