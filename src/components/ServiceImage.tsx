import { Image } from 'expo-image';
import { Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { colors, radius } from '@/theme';

/**
 * Catalog image with a graceful fallback.
 *
 * Not every catalog row has an image, and some filenames in the bucket are
 * stale. Both cases end up as a branded tile instead of a broken-image box or a
 * silent hole in the layout.
 */
export function ServiceImage({
  uri,
  width = '100%',
  height = 96,
  borderRadius = radius.md,
  contentFit = 'cover',
}: {
  uri: string | null;
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  contentFit?: 'cover' | 'contain';
}) {
  const [failed, setFailed] = useState(false);
  const showFallback = !uri || failed;

  if (showFallback) {
    return (
      <View style={[styles.fallback, { width, height, borderRadius }]}>
        <Sparkles size={Math.min(28, height / 3)} color={colors.primary} opacity={0.55} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={{ width, height, borderRadius, backgroundColor: colors.skeleton }}
      contentFit={contentFit}
      // Cross-fade rather than popping in, which reads as less janky while
      // scrolling a list of catalog rows.
      transition={180}
      cachePolicy="memory-disk"
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
  },
});
