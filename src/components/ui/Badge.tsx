import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const tonePalette: Record<BadgeTone, { background: string; foreground: string }> = {
  neutral: { background: colors.borderSoft, foreground: colors.textSecondary },
  brand: { background: colors.primarySoft, foreground: colors.primary },
  success: { background: colors.successSoft, foreground: colors.success },
  warning: { background: colors.warningSoft, foreground: colors.warning },
  danger: { background: colors.dangerSoft, foreground: colors.danger },
  info: { background: colors.infoSoft, foreground: colors.info },
};

export function Badge({
  label,
  tone = 'neutral',
  icon: Icon,
  style,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: LucideIcon;
  style?: ViewStyle;
}) {
  const palette = tonePalette[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.background }, style]}>
      {Icon ? <Icon size={12} color={palette.foreground} /> : null}
      <Text variant="captionSemi" style={{ color: palette.foreground }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Small red count bubble for the cart icon. */
export function CountBubble({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={styles.bubble}>
      <Text variant="overline" tone="inverse" style={styles.bubbleText}>
        {count > 9 ? '9+' : `${count}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  bubble: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    height: 18,
    justifyContent: 'center',
    minWidth: 18,
    paddingHorizontal: 3,
    position: 'absolute',
    right: -8,
    top: -6,
  },
  bubbleText: {
    letterSpacing: 0,
  },
});
