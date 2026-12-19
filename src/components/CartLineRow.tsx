import { Trash2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ServiceImage } from './ServiceImage';
import { Badge, PressableScale, Row, Text } from '@/components/ui';
import type { CartItem } from '@/store/cart';
import { imageUrl } from '@/lib/env';
import { formatCurrency } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

/** One line in the cart, with its variant, price and a remove control. */
export function CartLineRow({
  item,
  onRemove,
}: {
  item: CartItem;
  onRemove: () => void;
}) {
  const isSurgeRate = item.statusLabel === 'Weekend' || item.statusLabel === 'Holiday';

  return (
    <Row gap={spacing.md} align="flex-start" style={styles.row}>
      <ServiceImage
        uri={imageUrl.service(item.serviceImage)}
        width={60}
        height={60}
        borderRadius={radius.sm}
      />

      <View style={styles.body}>
        <Text variant="bodySemi" numberOfLines={2}>
          {item.serviceName}
        </Text>

        {item.serviceSubName ? (
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {item.serviceSubName}
          </Text>
        ) : null}

        <Row gap={spacing.sm} wrap>
          <Text variant="captionSemi" tone="brand">
            {item.priceFor}
          </Text>
          {isSurgeRate ? <Badge label={`${item.statusLabel} rate`} tone="warning" /> : null}
        </Row>

        <Row gap={spacing.sm} align="baseline" style={styles.priceRow}>
          <Text variant="bodySemi">{formatCurrency(item.amount)}</Text>
          {item.rate > item.amount ? (
            <Text variant="caption" tone="muted" style={styles.struck}>
              {formatCurrency(item.rate)}
            </Text>
          ) : null}
        </Row>
      </View>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.serviceName} from cart`}
        onPress={onRemove}
        activeScale={0.9}
        style={styles.removeButton}
      >
        <Trash2 size={16} color={colors.danger} />
      </PressableScale>
    </Row>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: spacing.md,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  priceRow: {
    marginTop: spacing.xs,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  removeButton: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.pill,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
});
