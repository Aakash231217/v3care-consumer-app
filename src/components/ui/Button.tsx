import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, radius, shadow, spacing, type } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and blocks presses. */
  loading?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  /** Secondary line under the label, e.g. a price on the checkout CTA. */
  caption?: string;
  style?: ViewStyle;
  testID?: string;
};

const sizeStyles: Record<ButtonSize, { height: number; paddingHorizontal: number; icon: number }> =
  {
    sm: { height: 38, paddingHorizontal: spacing.base, icon: 16 },
    md: { height: 46, paddingHorizontal: spacing.lg, icon: 18 },
    lg: { height: 54, paddingHorizontal: spacing.xl, icon: 20 },
  };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  fullWidth = false,
  caption,
  style,
  testID,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const metrics = sizeStyles[size];
  const palette = variantPalette(variant, isDisabled);

  const iconNode = Icon ? <Icon size={metrics.icon} color={palette.foreground} /> : null;

  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      accessibilityLabel={caption ? `${label}. ${caption}` : label}
      disabled={isDisabled}
      haptic={variant === 'primary'}
      onPress={onPress}
      style={[
        styles.base,
        {
          minHeight: caption ? metrics.height + 10 : metrics.height,
          paddingHorizontal: metrics.paddingHorizontal,
          backgroundColor: palette.background,
          borderColor: palette.border,
          borderWidth: palette.border === 'transparent' ? 0 : 1,
        },
        variant === 'primary' && !isDisabled ? shadow.soft : null,
        fullWidth ? styles.fullWidth : null,
        style,
      ].filter(Boolean) as ViewStyle[]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.foreground} />
      ) : (
        <View style={styles.content}>
          {iconPosition === 'left' ? iconNode : null}
          <View>
            <Text
              variant="button"
              style={[styles.label, { color: palette.foreground }]}
              numberOfLines={1}
            >
              {label}
            </Text>
            {caption ? (
              <Text
                variant="caption"
                style={[styles.caption, { color: palette.foreground }]}
                numberOfLines={1}
              >
                {caption}
              </Text>
            ) : null}
          </View>
          {iconPosition === 'right' ? iconNode : null}
        </View>
      )}
    </PressableScale>
  );
}

function variantPalette(
  variant: ButtonVariant,
  isDisabled: boolean,
): { background: string; foreground: string; border: string } {
  if (isDisabled) {
    // One disabled treatment for every variant, so a disabled CTA never looks
    // like an enabled secondary button.
    return {
      background: variant === 'ghost' || variant === 'outline' ? 'transparent' : colors.borderSoft,
      foreground: colors.textDisabled,
      border: variant === 'outline' ? colors.border : 'transparent',
    };
  }

  switch (variant) {
    case 'primary':
      return { background: colors.primary, foreground: colors.textInverse, border: 'transparent' };
    case 'secondary':
      return { background: colors.primarySoft, foreground: colors.primary, border: colors.primaryBorder };
    case 'outline':
      return { background: colors.surface, foreground: colors.text, border: colors.border };
    case 'ghost':
      return { background: 'transparent', foreground: colors.primary, border: 'transparent' };
    case 'danger':
      return { background: colors.danger, foreground: colors.textInverse, border: 'transparent' };
  }
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: radius.md,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  label: {
    textAlign: 'center',
  },
  caption: {
    fontFamily: type.caption.fontFamily,
    marginTop: 1,
    opacity: 0.9,
    textAlign: 'center',
  },
});
