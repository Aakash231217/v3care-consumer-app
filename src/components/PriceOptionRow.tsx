import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Badge, PressableScale, Row, Text } from '@/components/ui';
import type { ServicePrice } from '@/api/types';
import { discountPercent, formatCurrency, toAmount } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

/**
 * One selectable price variant, e.g. "2 Bathroom Dc — ₹1,799".
 *
 * Selection is a single choice per service (matching the website), so this
 * renders as a radio row rather than a checkbox.
 */
export function PriceOptionRow({
  price,
  selected,
  onPress,
}: {
  price: ServicePrice;
  selected: boolean;
  onPress: () => void;
}) {
  const amount = toAmount(price.service_price_amount);
  const rate = toAmount(price.service_price_rate);
  const savings = discountPercent(rate, amount);
  const isSurgeRate = price.status_label === 'Weekend' || price.status_label === 'Holiday';

  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${price.service_price_for}, ${formatCurrency(amount)}`}
      onPress={onPress}
      activeScale={0.985}
      style={[
        styles.row,
        {
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.radio,
          {
            borderColor: selected ? colors.primary : colors.textDisabled,
            backgroundColor: selected ? colors.primary : 'transparent',
          },
        ]}
      >
        {selected ? <Check size={13} color={colors.textInverse} strokeWidth={3} /> : null}
      </View>

      <View style={styles.body}>
        <Text variant="bodySemi" numberOfLines={2}>
          {price.service_price_for}
        </Text>
        {isSurgeRate ? (
          <Badge label={`${price.status_label} rate`} tone="warning" style={styles.badge} />
        ) : null}
      </View>

      <View style={styles.priceBlock}>
        <Text variant="price">{formatCurrency(amount)}</Text>
        {rate > amount ? (
          <Row gap={spacing.xs}>
            <Text variant="caption" tone="muted" style={styles.struck}>
              {formatCurrency(rate)}
            </Text>
            {savings > 0 ? (
              <Text variant="captionSemi" tone="success">
                {savings}% off
              </Text>
            ) : null}
          </Row>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  radio: {
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  body: {
    flex: 1,
    gap: spacing.xs,
  },
  badge: {
    alignSelf: 'flex-start',
  },
  priceBlock: {
    alignItems: 'flex-end',
    gap: 2,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
});
