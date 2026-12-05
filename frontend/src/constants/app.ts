import type { ThemeColor } from '@/constants/theme';
import type { IconName } from '@/components/ui/icon';
import type { ScanStatus } from '@/types';

/** Nama aplikasi sementara. Ganti di sini saja, otomatis berubah di semua halaman. */
export const APP_NAME = 'GaitCheck';

/** Lama perekaman gerak (ms). */
export const RECORD_DURATION_MS = 15_000;

export const STATUS_META: Record<
  ScanStatus,
  { label: string; description: string; color: ThemeColor; soft: ThemeColor; icon: IconName }
> = {
  normal: {
    label: 'Normal',
    description: 'Pola langkah stabil dan seimbang.',
    color: 'success',
    soft: 'successSoft',
    icon: 'checkCircle',
  },
  lelah: {
    label: 'Lelah',
    description: 'Langkah melambat dan kurang konsisten. Disarankan istirahat.',
    color: 'warning',
    soft: 'warningSoft',
    icon: 'warning',
  },
  mabuk: {
    label: 'Mabuk',
    description: 'Goyangan tubuh tinggi dan langkah tidak simetris.',
    color: 'danger',
    soft: 'dangerSoft',
    icon: 'danger',
  },
};
