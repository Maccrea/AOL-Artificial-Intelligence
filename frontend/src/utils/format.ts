const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const pad = (n: number) => String(n).padStart(2, '0');

/** "20 Nov 2026" */
export function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "14.05" */
export function formatTime(iso: string) {
  const d = new Date(iso);
  return `${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

/** "20 Nov 2026, 14.05" */
export function formatDateTime(iso: string) {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Selisih hari kalender dari hari ini (0 = hari ini, 1 = kemarin). */
export function daysAgo(iso: string) {
  return Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86_400_000);
}

/** "Hari ini, 14.05" / "Kemarin, 09.12" / "18 Nov 2026, 10.00" */
export function formatRelative(iso: string) {
  const diff = daysAgo(iso);
  if (diff === 0) return `Hari ini, ${formatTime(iso)}`;
  if (diff === 1) return `Kemarin, ${formatTime(iso)}`;
  return formatDateTime(iso);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

/** "3171********0001" */
export function maskNik(nik: string) {
  if (nik.length < 8) return nik;
  return `${nik.slice(0, 4)}${'*'.repeat(nik.length - 8)}${nik.slice(-4)}`;
}

export function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

/** 7500 -> "00:07" */
export function formatSeconds(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}
