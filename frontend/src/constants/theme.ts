import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0B111E',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    background: '#F8FAFC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E2E8F0',
    border: '#E2E8F0',
    primary: '#0D9488',
    primarySoft: '#CCFBF1',
    onPrimary: '#FFFFFF',
    success: '#059669',
    successSoft: '#D1FAE5',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    danger: '#E11D48',
    dangerSoft: '#FFE4E6',
    chart1: '#0D9488',
    chart2: '#10B981',
    chart3: '#F59E0B',
  },
  dark: {
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    background: '#07090D',
    backgroundElement: '#0E131B',
    backgroundSelected: '#161E2B',
    border: '#1E293B',
    primary: '#10B981',
    primarySoft: '#062C22',
    onPrimary: '#04130E',
    success: '#34D399',
    successSoft: '#062E22',
    warning: '#FBBF24',
    warningSoft: '#2E1E05',
    danger: '#FB7185',
    dangerSoft: '#2E0A14',
    chart1: '#10B981',
    chart2: '#38BDF8',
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
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
} as const;

export const MaxContentWidth = 640;