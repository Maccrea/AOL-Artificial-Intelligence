import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextFieldProps = TextInputProps & {
  label?: string;
  icon?: IconName;
  error?: string;
  hint?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

/** Input teks dengan label, ikon, pesan error, dan toggle lihat password. */
export function TextField({
  label,
  icon,
  error,
  hint,
  containerStyle,
  secureTextEntry,
  multiline,
  onFocus,
  onBlur,
  style,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const borderColor = error ? theme.danger : focused ? theme.primary : theme.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <ThemedText type="smallBold" themeColor="textSecondary">
          {label}
        </ThemedText>
      )}
      <View
        style={[
          styles.field,
          multiline && styles.multiline,
          { borderColor, backgroundColor: theme.backgroundElement },
        ]}>
        {icon && <Icon name={icon} size={18} color="textSecondary" />}
        <TextInput
          placeholderTextColor={theme.textMuted}
          secureTextEntry={secureTextEntry && hidden}
          multiline={multiline}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: theme.text }, multiline && styles.inputMultiline, style]}
          {...rest}
        />
        {secureTextEntry && (
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Tampilkan password' : 'Sembunyikan password'}
            onPress={() => setHidden((h) => !h)}>
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={18} color="textSecondary" />
          </Pressable>
        )}
      </View>
      {error ? (
        <ThemedText type="caption" themeColor="danger">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one + 2,
  },
  field: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  multiline: {
    minHeight: 100,
    alignItems: 'flex-start',
    paddingVertical: Spacing.two + 4,
  },
  inputMultiline: {
    textAlignVertical: 'top',
    alignSelf: 'stretch',
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: Spacing.two,
  },
});
