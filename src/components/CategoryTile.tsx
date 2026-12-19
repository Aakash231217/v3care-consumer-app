import { StyleSheet, View } from 'react-native';

import { ServiceImage } from './ServiceImage';
import { PressableScale, Text } from '@/components/ui';
import type { ServiceSuper } from '@/api/types';
import { imageUrl } from '@/lib/env';
import { colors, radius, spacing } from '@/theme';

/**
 * Category tile for the home grid.
 *
 * A fixed width keeps rows aligned across categories whose names wrap to two
 * lines, and the name is clamped to two lines so a long one cannot push the
 * tile taller than its neighbours.
 */
export const CATEGORY_TILE_WIDTH = 104;

export function CategoryTile({
  category,
  onPress,
  /** Overridden on the home grid, which divides the screen into equal columns. */
  width = CATEGORY_TILE_WIDTH,
}: {
  category: ServiceSuper;
  onPress: () => void;
  width?: number;
}) {
  const count = category.total ?? 0;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${category.serviceSuper}, ${count} service${count === 1 ? '' : 's'}`}
      onPress={onPress}
      style={[styles.tile, { width }]}
      activeScale={0.95}
    >
      <View style={styles.imageWrap}>
        <ServiceImage
          uri={imageUrl.serviceSuper(category.serviceSuper_image)}
          height={72}
          borderRadius={radius.md}
        />
      </View>
      <Text variant="captionSemi" align="center" numberOfLines={2} style={styles.name}>
        {category.serviceSuper}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    gap: spacing.sm,
  },
  imageWrap: {
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  name: {
    minHeight: 36,
  },
});
