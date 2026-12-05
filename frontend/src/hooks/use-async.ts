import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

type AsyncState<T> = {
  data?: T;
  error?: Error;
  loading: boolean;
};

/**
 * Jalankan fungsi async (dari `@/services/api`) dan simpan hasilnya.
 * Otomatis fetch ulang setiap screen kembali fokus, jadi data selalu segar
 * (mis. setelah petugas menyimpan pemeriksaan baru).
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ loading: true });
  const [refreshing, setRefreshing] = useState(false);
  const [nonce, setNonce] = useState(0);

  useFocusEffect(
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useCallback(() => {
      let active = true;
      setState((prev) => ({ ...prev, loading: prev.data === undefined }));
      fn()
        .then((data) => active && setState({ data, loading: false }))
        .catch((error: Error) => active && setState({ error, loading: false }))
        .finally(() => active && setRefreshing(false));
      return () => {
        active = false;
      };
    }, [...deps, nonce])
  );

  return {
    ...state,
    refreshing,
    /** Untuk pull-to-refresh. */
    refresh: () => {
      setRefreshing(true);
      setNonce((n) => n + 1);
    },
    reload: () => setNonce((n) => n + 1),
  };
}
