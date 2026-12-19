import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { colors, type as typeScale } from '@/theme';

export type TextVariant = keyof typeof typeScale;

export type TextTone =
  | 'default'
  | 'secondary'
  | 'muted'
  | 'inverse'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger';

const tones: Record<TextTone, string> = {
  default: colors.text,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  inverse: colors.textInverse,
  brand: colors.primary,
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
};

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  align?: TextStyle['textAlign'];
  /** Renders the label in caps with tracking, for section eyebrows. */
  uppercase?: boolean;
};

/**
 * The only text component screens should use. It pins font family, size and
 * line height to the type scale, which is what keeps headings and prices
 * looking the same on both platforms.
 */
export function Text({
  variant = 'body',
  tone = 'default',
  align,
  uppercase,
  style,
  ...rest
}: TextProps) {
  return (
    <RNText
      {...rest}
      style={[
        typeScale[variant],
        { color: tones[tone] },
        align ? { textAlign: align } : null,
        uppercase ? { textTransform: 'uppercase' } : null,
        style,
      ]}
    />
  );
}
