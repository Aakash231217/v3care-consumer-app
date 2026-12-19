import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from './Text';
import { colors, radius, spacing, type } from '@/theme';

const LENGTH = 6;

/**
 * Six-box OTP field.
 *
 * One hidden TextInput holds the value and the boxes are drawn from it. Six
 * separate inputs look the same but break backspace, paste and SMS autofill,
 * which is exactly what people use on this screen.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  autoFocus = true,
  disabled = false,
  error = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
  error?: boolean;
}) {
  const inputRef = useRef<TextInput>(null);
  const completedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!autoFocus || disabled) return;
    // A short delay lets the screen transition settle before the keyboard opens,
    // otherwise the animation stutters on Android.
    const timer = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(timer);
  }, [autoFocus, disabled]);

  useEffect(() => {
    if (value.length === LENGTH && completedFor.current !== value) {
      completedFor.current = value;
      onComplete?.(value);
    }
    if (value.length < LENGTH) {
      completedFor.current = null;
    }
  }, [onComplete, value]);

  const digits = Array.from({ length: LENGTH }, (_, index) => value[index] ?? '');
  const activeIndex = Math.min(value.length, LENGTH - 1);

  return (
    <Pressable
      accessibilityLabel="Enter the 6 digit code"
      disabled={disabled}
      onPress={() => inputRef.current?.focus()}
      style={styles.row}
    >
      {digits.map((digit, index) => {
        const isActive = !disabled && index === activeIndex;
        return (
          <View
            key={index}
            style={[
              styles.box,
              {
                borderColor: error
                  ? colors.danger
                  : isActive
                    ? colors.primary
                    : digit
                      ? colors.textMuted
                      : colors.border,
                backgroundColor: disabled ? colors.borderSoft : colors.surface,
              },
            ]}
          >
            <Text variant="h2" tone={error ? 'danger' : 'default'}>
              {digit}
            </Text>
          </View>
        );
      })}

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(next) => onChange(next.replace(/\D/g, '').slice(0, LENGTH))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        maxLength={LENGTH}
        editable={!disabled}
        caretHidden
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  box: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    flex: 1,
    height: 56,
    justifyContent: 'center',
  },
  hiddenInput: {
    // Kept on-screen but invisible: `display: none` stops it receiving focus,
    // and a negative position breaks SMS autofill on some Android keyboards.
    color: 'transparent',
    fontSize: type.body.fontSize,
    height: 56,
    left: 0,
    opacity: 0,
    position: 'absolute',
    top: 0,
    width: '100%',
  },
});
