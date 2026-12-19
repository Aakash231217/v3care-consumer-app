import { StyleSheet, View } from 'react-native';

import { Card, Row, Stepper, Text } from '@/components/ui';
import { discountPercent, formatCurrency } from '@/lib/format';
import type { SeatPricing } from '@/lib/seatPricing';
import { colors, spacing } from '@/theme';

/**
 * Seat-count picker for sofa cleaning, which is priced per seat rather than from
 * the fixed price list. Shows the per-seat rate so the total is self-explanatory.
 */
export function SeatSelector({
  pricing,
  seatCount,
  onChange,
}: {
  pricing: SeatPricing;
  seatCount: number;
  onChange: (seats: number) => void;
}) {
  const payable = seatCount * pricing.pricePerSeat;
  const listTotal = seatCount * pricing.ratePerSeat;
  const savings = discountPercent(listTotal, payable);

  return (
    <Card>
      <Row justify="space-between" align="flex-start">
        <View style={styles.labelBlock}>
          <Text variant="h4">How many seats?</Text>
          <Text variant="caption" tone="secondary">
            {formatCurrency(pricing.pricePerSeat)} per seat
          </Text>
        </View>
      </Row>

      <View style={styles.stepperRow}>
        <Stepper
          value={seatCount}
          min={pricing.minSeats}
          max={pricing.maxSeats}
          onChange={onChange}
          suffix={seatCount === 1 ? 'seat' : 'seats'}
        />
      </View>

      <View style={styles.totalRow}>
        <Text variant="bodyMedium" tone="secondary">
          Total for {seatCount} seats
        </Text>
        <Row gap={spacing.sm} align="baseline">
          {listTotal > payable ? (
            <Text variant="caption" tone="muted" style={styles.struck}>
              {formatCurrency(listTotal)}
            </Text>
          ) : null}
          <Text variant="price">{formatCurrency(payable)}</Text>
        </Row>
      </View>

      {savings > 0 ? (
        <Text variant="captionSemi" tone="success">
          You save {formatCurrency(listTotal - payable)} ({savings}% off)
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  labelBlock: {
    gap: 2,
  },
  stepperRow: {
    marginTop: spacing.md,
  },
  totalRow: {
    alignItems: 'center',
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.base,
    paddingTop: spacing.md,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
});
