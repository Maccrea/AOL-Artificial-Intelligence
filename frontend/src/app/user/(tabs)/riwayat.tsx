import { HistoryList } from '@/components/scan/history-list';
import { AppHeader } from '@/components/ui/app-header';
import { Screen } from '@/components/ui/screen';
import { useCitizen } from '@/context/auth';
import { useAsync } from '@/hooks/use-async';
import { getCitizenHistory } from '@/services/api';

/** Riwayat Lengkap User: list kronologis semua pemeriksaan ke KTP user. */
export default function UserRiwayat() {
  const citizen = useCitizen();
  const { data, loading, error, refreshing, refresh, reload } = useAsync(
    () => getCitizenHistory(citizen.id),
    [citizen.id]
  );

  return (
    <Screen
      scroll={false}
      header={<AppHeader title="Riwayat" subtitle="Semua pemeriksaan atas e-KTP kamu" large />}
      contentStyle={{ paddingHorizontal: 0, paddingBottom: 0 }}>
      <HistoryList
        items={data}
        loading={loading}
        error={error}
        perspective="user"
        refreshing={refreshing}
        onRefresh={refresh}
        onRetry={reload}
      />
    </Screen>
  );
}
