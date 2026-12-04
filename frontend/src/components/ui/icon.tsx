import { SymbolView } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Daftar ikon aplikasi. iOS pakai SF Symbols, Android & web pakai Material Symbols.
 * Tambah ikon baru cukup di sini, lalu panggil <Icon name="..." />.
 */
const ICONS = {
  home: { ios: 'house', android: 'home', web: 'home' },
  homeFill: { ios: 'house.fill', android: 'home', web: 'home' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  profileFill: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  nfc: { ios: 'wave.3.right', android: 'nfc', web: 'nfc' },
  idCard: { ios: 'person.text.rectangle', android: 'badge', web: 'badge' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronLeft: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  danger: { ios: 'xmark.octagon.fill', android: 'dangerous', web: 'dangerous' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  phone: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  pulse: { ios: 'waveform.path.ecg', android: 'monitor_heart', web: 'monitor_heart' },
  walk: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  shield: { ios: 'checkmark.shield.fill', android: 'verified_user', web: 'verified_user' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  note: { ios: 'note.text', android: 'description', web: 'description' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  eye: { ios: 'eye', android: 'visibility', web: 'visibility' },
  eyeOff: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' },
  sensor: { ios: 'gyroscope', android: 'sensors', web: 'sensors' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  user: { ios: 'person', android: 'person', web: 'person' },
} as const;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  /** Warna dari tema (default: text). */
  color?: ThemeColor;
  /** Warna bebas, menimpa `color`. */
  tintColor?: string;
  style?: StyleProp<ViewStyle>;
};

export function Icon({ name, size = 22, color = 'text', tintColor, style }: IconProps) {
  const theme = useTheme();
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={tintColor ?? theme[color]}
      style={[{ width: size, height: size }, style]}
    />
  );
}
