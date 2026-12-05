import { BottomTabs } from '@/components/navigation/bottom-tabs';

/** Bottom tab user: Beranda · Riwayat · Profil (komponen sama dengan petugas). */
export default function UserTabsLayout() {
  return (
    <BottomTabs
      tabs={[
        { name: 'beranda', href: '/user', label: 'Beranda', icon: 'home', activeIcon: 'homeFill' },
        { name: 'riwayat', href: '/user/riwayat', label: 'Riwayat', icon: 'history' },
        { name: 'profil', href: '/user/profil', label: 'Profil', icon: 'profile', activeIcon: 'profileFill' },
      ]}
    />
  );
}
