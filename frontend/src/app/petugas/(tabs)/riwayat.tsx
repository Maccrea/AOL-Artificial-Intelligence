import { HistoryList } from '@/components/scan/history-list';
import { AppHeader } from '@/components/ui/app-header';
import { Screen } from '@/components/ui/screen';
import { useOfficer } from '@/context/auth';
import { useAsync } from '@/hooks/use-async';
import { getOfficerHistory } from '@/services/api';

/** Riwayat Petugas: semua log pemeriksaan + filter tanggal, status, dan search NIK/Nama. */
export default function PetugasRiwayat() {
  const officer = useOfficer();
  const { data, loading, error, refreshing, refresh, reload } = useAsync(
    () => getOfficerHistory(officer.id),
    [officer.id]
  );

  return (
    <Screen scroll={false} header={<AppHeader title="Riwayat" subtitle="Semua pemeriksaan yang kamu proses" large />} contentStyle={{ paddingHorizontal: 0, paddingBottom: 0 }}>
      <HistoryList
        items={data}
        loading={loading}
        error={error}
        perspective="petugas"
        filterable
        refreshing={refreshing}
        onRefresh={refresh}
        onRetry={reload}
      />
    </Screen>
  );
}
