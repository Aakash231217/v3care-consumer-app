import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

export type ChipProps = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  icon?: LucideIcon;
  style?: ViewStyle;
};

/** Filter / choice chip. Used for booking filters and time slots. */
export function Chip({ label, selected = false, disabled = false, onPress, icon: Icon, style }: ChipProps) {
  const foreground = disabled
    ? colors.textDisabled
    : selected
      ? colors.textInverse
      : colors.textSecondary;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled || !onPress}
      onPress={onPress}
      activeScale={0.96}
      style={[
        styles.chip,
        {
          backgroundColor: disabled
            ? colors.borderSoft
            : selected
              ? colors.primary
              : colors.surface,
          borderColor: disabled ? colors.border : selected ? colors.primary : colors.border,
        },
        style,
      ].filter(Boolean) as ViewStyle[]}
    >
      {Icon ? <Icon size={14} color={foreground} /> : null}
      <Text variant="captionSemi" style={{ color: foreground }} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: 34,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
