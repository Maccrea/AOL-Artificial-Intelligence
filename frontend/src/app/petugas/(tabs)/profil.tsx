import { ProfileView } from '@/components/profile-view';
import { useOfficer } from '@/context/auth';

export default function PetugasProfil() {
  const officer = useOfficer();
  return (
    <ProfileView
      name={officer.name}
      roleLabel="Petugas"
      info={[
        { icon: 'idCard', label: 'NIP', value: officer.nip },
        { icon: 'mail', label: 'Email', value: officer.email },
        { icon: 'location', label: 'Pos tugas', value: officer.post },
      ]}
    />
  );
}
