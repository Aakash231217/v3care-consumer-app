import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { colors, radius, spacing } from '@/theme';

export type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
};

/**
 * Placeholder block with a slow opacity pulse.
 *
 * Loading states use these rather than a centred spinner so the page keeps its
 * shape while data arrives, which is what stops the layout from jumping.
 */
export function Skeleton({ width = '100%', height = 16, borderRadius = radius.xs, style }: SkeletonProps) {
  const progress = useSharedValue(0.55);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 850, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: colors.skeleton }, animatedStyle, style]}
    />
  );
}

/** Skeleton shaped like a service row: thumbnail, two lines, price. */
export function ServiceCardSkeleton() {
  return (
    <View style={styles.serviceCard}>
      <Skeleton width={84} height={84} borderRadius={radius.md} />
      <View style={styles.serviceCardBody}>
        <Skeleton width="70%" height={16} />
        <Skeleton width="45%" height={12} />
        <Skeleton width="30%" height={18} />
      </View>
    </View>
  );
}

export function CategoryTileSkeleton() {
  return (
    <View style={styles.categoryTile}>
      <Skeleton width="100%" height={72} borderRadius={radius.md} />
      <Skeleton width="80%" height={12} />
    </View>
  );
}

export function BookingCardSkeleton() {
  return (
    <View style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <Skeleton width={120} height={14} />
        <Skeleton width={72} height={22} borderRadius={radius.pill} />
      </View>
      <Skeleton width="100%" height={1} />
      <Skeleton width="60%" height={16} />
      <Skeleton width="40%" height={12} />
      <Skeleton width="100%" height={40} borderRadius={radius.sm} />
    </View>
  );
}

/** Repeats a skeleton row `count` times, for list placeholders. */
export function SkeletonList({
  count = 4,
  gap = spacing.md,
  children,
}: {
  count?: number;
  gap?: number;
  children: () => React.ReactNode;
}) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index}>{children()}</View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  serviceCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  serviceCardBody: {
    flex: 1,
    gap: spacing.sm,
  },
  categoryTile: {
    alignItems: 'center',
    gap: spacing.sm,
    width: 96,
  },
  bookingCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
    padding: spacing.base,
  },
  bookingHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
