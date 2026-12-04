import { ProfileView } from '@/components/profile-view';
import { useCitizen } from '@/context/auth';
import { maskNik } from '@/utils/format';

export default function UserProfil() {
  const citizen = useCitizen();
  return (
    <ProfileView
      name={citizen.name}
      roleLabel="Peserta"
      info={[
        { icon: 'idCard', label: 'NIK', value: maskNik(citizen.nik) },
        {
          icon: citizen.linkedVia === 'nfc' ? 'nfc' : 'idCard',
          label: 'Metode verifikasi',
          value: citizen.linkedVia === 'nfc' ? 'Tap e-KTP (NFC)' : 'NIK manual',
        },
      ]}
    />
  );
}
