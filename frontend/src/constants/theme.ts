/**
 * Design tokens aplikasi: warna (light & dark), spacing, radius, font.
 * Semua komponen ambil warna lewat hook `useTheme()`, jangan hardcode warna di screen.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    background: '#FFFFFF',
    backgroundElement: '#F1F5F9',
    backgroundSelected: '#E2E8F0',
    border: '#E2E8F0',
    primary: '#2563EB',
    primarySoft: '#DBEAFE',
    onPrimary: '#FFFFFF',
    success: '#16A34A',
    successSoft: '#DCFCE7',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    chart1: '#2563EB',
    chart2: '#16A34A',
    chart3: '#F59E0B',
  },
  dark: {
    text: '#F8FAFC',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',
    background: '#09090B',
    backgroundElement: '#18181B',
    backgroundSelected: '#27272A',
    border: '#27272A',
    primary: '#3B82F6',
    primarySoft: '#172554',
    onPrimary: '#FFFFFF',
    success: '#22C55E',
    successSoft: '#052E16',
    warning: '#F59E0B',
    warningSoft: '#451A03',
    danger: '#EF4444',
    dangerSoft: '#450A0A',
    chart1: '#60A5FA',
    chart2: '#4ADE80',
    chart3: '#FBBF24',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const MaxContentWidth = 640;
