import type { LucideIcon } from 'lucide-react-native';
import { forwardRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Text } from './Text';
import { colors, radius, spacing, type } from '@/theme';

export type InputProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  /** Shown under the field in red; also turns the border red. */
  error?: string | null;
  /** Shown under the field in grey when there is no error. */
  hint?: string;
  icon?: LucideIcon;
  /** Rendered at the right edge, e.g. a "use my location" button. */
  trailing?: React.ReactNode;
  /** Fixed text before the input, e.g. `+91`. */
  prefix?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
  multilineRows?: number;
};

/**
 * Labelled text field.
 *
 * The border colour carries three states (rest, focus, error) because on a form
 * this dense, a red message alone is easy to miss.
 */
export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    error,
    hint,
    icon: Icon,
    trailing,
    prefix,
    required = false,
    containerStyle,
    multilineRows,
    onFocus,
    onBlur,
    multiline,
    ...rest
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const hasError = typeof error === 'string' && error.length > 0;

  const borderColor = hasError ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={containerStyle}>
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="captionSemi" tone="secondary">
            {label}
          </Text>
          {required ? (
            <Text variant="captionSemi" tone="danger">
              *
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.field,
          {
            borderColor,
            backgroundColor: focused ? colors.surface : colors.canvas,
            alignItems: multiline ? 'flex-start' : 'center',
            paddingVertical: multiline ? spacing.md : 0,
            minHeight: multiline ? undefined : 50,
          },
        ]}
      >
        {Icon ? (
          <Icon
            size={18}
            color={hasError ? colors.danger : focused ? colors.primary : colors.textMuted}
          />
        ) : null}

        {prefix ? (
          <Text variant="bodyMedium" tone="secondary">
            {prefix}
          </Text>
        ) : null}

        <TextInput
          ref={ref}
          {...rest}
          multiline={multiline}
          numberOfLines={multiline ? (multilineRows ?? 3) : 1}
          placeholderTextColor={colors.textDisabled}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            multiline
              ? { height: (multilineRows ?? 3) * 22, textAlignVertical: 'top' }
              : null,
          ]}
        />

        {trailing}
      </View>

      {hasError ? (
        <Text variant="caption" tone="danger" style={styles.helper}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="muted" style={styles.helper}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    gap: 2,
    marginBottom: spacing.xs,
  },
  field: {
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontFamily: type.body.fontFamily,
    fontSize: type.bodyLg.fontSize,
    // A height on the wrapper plus padding here is what keeps the caret
    // vertically centred on Android without clipping descenders.
    paddingVertical: spacing.sm,
  },
  helper: {
    marginTop: spacing.xs,
  },
});
