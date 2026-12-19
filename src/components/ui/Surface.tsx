import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, radius, shadow, spacing } from '@/theme';

export type CardProps = ViewProps & {
  children: ReactNode;
  /** `flat` for lists on a white background, `raised` for cards on canvas. */
  elevation?: 'flat' | 'soft' | 'raised';
  padded?: boolean;
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
};

/** The standard content container: white, rounded, hairline border. */
export function Card({
  children,
  elevation = 'soft',
  padded = true,
  onPress,
  style,
  ...rest
}: CardProps) {
  const cardStyle = [
    styles.card,
    padded ? styles.padded : null,
    elevation === 'soft' ? shadow.soft : elevation === 'raised' ? shadow.card : null,
    style,
  ].filter(Boolean) as ViewStyle[];

  if (onPress) {
    return (
      <PressableScale accessibilityRole="button" onPress={onPress} style={cardStyle} dimOnPress>
        {children}
      </PressableScale>
    );
  }

  return (
    <View {...rest} style={cardStyle}>
      {children}
    </View>
  );
}

export function Divider({ style, inset = false }: { style?: ViewStyle; inset?: boolean }) {
  return <View style={[styles.divider, inset ? styles.dividerInset : null, style]} />;
}

/** Vertical or horizontal gap. Clearer at call sites than a margin on a sibling. */
export function Spacer({ size = spacing.base, horizontal = false }: { size?: number; horizontal?: boolean }) {
  return <View style={horizontal ? { width: size } : { height: size }} />;
}

export function Row({
  children,
  gap = spacing.sm,
  align = 'center',
  justify = 'flex-start',
  wrap = false,
  style,
}: {
  children: ReactNode;
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
  style?: ViewStyle | ViewStyle[];
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: align,
          justifyContent: justify,
          gap,
          flexWrap: wrap ? 'wrap' : 'nowrap',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Section title with an optional right-hand action. */
export function SectionHeader({
  title,
  subtitle,
  action,
  style,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={styles.sectionHeaderText}>
        <Text variant="h3">{title}</Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary" style={styles.sectionSubtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  padded: {
    padding: spacing.base,
  },
  divider: {
    backgroundColor: colors.border,
    height: StyleSheet.hairlineWidth,
  },
  dividerInset: {
    marginHorizontal: spacing.base,
  },
  sectionHeader: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionHeaderText: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  sectionSubtitle: {
    marginTop: 2,
  },
});
