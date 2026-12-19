import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ServiceImage } from './ServiceImage';
import { Card, Row, Text } from '@/components/ui';
import type { Service } from '@/api/types';
import { imageUrl } from '@/lib/env';
import { stripHtml } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

/**
 * Service row used in category listings and search results.
 *
 * The API's meta description is marketing copy full of HTML entities, so it is
 * stripped and clamped rather than shown raw.
 */
export function ServiceCard({
  service,
  onPress,
  /** Rendered under the name, e.g. "4 options" once sub-services are known. */
  meta,
}: {
  service: Service;
  onPress: () => void;
  meta?: string;
}) {
  const description = stripHtml(service.service_meta_description ?? '');

  return (
    <Card onPress={onPress} padded={false} style={styles.card}>
      <Row gap={spacing.md} align="center" style={styles.inner}>
        <ServiceImage
          uri={imageUrl.service(service.service_image)}
          width={84}
          height={84}
          borderRadius={radius.md}
        />

        <View style={styles.body}>
          <Text variant="h4" numberOfLines={2}>
            {service.service}
          </Text>

          {meta ? (
            <Text variant="captionSemi" tone="brand">
              {meta}
            </Text>
          ) : null}

          {description.length > 0 ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {description}
            </Text>
          ) : null}
        </View>

        <ChevronRight size={20} color={colors.textMuted} />
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    // The image bleeds to the card edge, so padding lives on the inner row.
    paddingVertical: 0,
  },
  inner: {
    padding: spacing.md,
  },
  body: {
    flex: 1,
    gap: 3,
  },
});
