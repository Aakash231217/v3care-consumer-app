import { CalendarDays, ChevronRight, Clock, MapPin } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ServiceImage } from './ServiceImage';
import { Badge, Card, Divider, Row, Text } from '@/components/ui';
import type { CustomerBooking } from '@/api/types';
import { getStatusMeta } from '@/lib/bookingStatus';
import { imageUrl } from '@/lib/env';
import { formatCurrency, formatDateShort, joinAddress } from '@/lib/format';
import { colors, spacing } from '@/theme';

/**
 * Booking summary card for the Bookings tab.
 *
 * A booking can hold several services under one reference, so the card leads
 * with the reference and status, lists up to two service lines, and rolls the
 * rest into a "+N more" line rather than growing without limit.
 */
const MAX_VISIBLE_LINES = 2;

export function BookingCard({
  booking,
  onPress,
  /** Marks a booking still cached locally, not yet read back from the server. */
  pendingSync = false,
}: {
  booking: CustomerBooking;
  onPress: () => void;
  pendingSync?: boolean;
}) {
  const status = getStatusMeta(booking.order_status);
  const visibleItems = booking.items.slice(0, MAX_VISIBLE_LINES);
  const hiddenCount = Math.max(0, booking.items.length - visibleItems.length);
  const address = joinAddress(
    booking.order_flat,
    booking.order_building,
    booking.order_sub_locality || booking.order_locality,
  );

  return (
    <Card onPress={onPress} padded={false}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="captionSemi" tone="muted">
            {booking.order_ref_group}
          </Text>
          <Text variant="caption" tone="secondary">
            Booked on {formatDateShort(booking.order_date)}
          </Text>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>

      <Divider />

      <View style={styles.body}>
        {visibleItems.map((item, index) => (
          <Row key={`${item.id}-${index}`} gap={spacing.md} align="center">
            <ServiceImage uri={imageUrl.service(item.service_image)} width={44} height={44} />
            <View style={styles.itemText}>
              <Text variant="bodySemi" numberOfLines={1}>
                {item.order_service ?? item.order_custom ?? 'Service'}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {[item.order_service_sub, item.order_service_price_for]
                  .filter((part) => part && part !== 'null')
                  .join(' · ') || 'Details with our team'}
              </Text>
            </View>
          </Row>
        ))}

        {hiddenCount > 0 ? (
          <Text variant="captionSemi" tone="brand">
            +{hiddenCount} more service{hiddenCount === 1 ? '' : 's'} in this booking
          </Text>
        ) : null}

        <View style={styles.metaBlock}>
          <Row gap={spacing.sm} align="center">
            <CalendarDays size={14} color={colors.textMuted} />
            <Text variant="caption" tone="secondary">
              {formatDateShort(booking.order_service_date)}
            </Text>
            {booking.order_time ? (
              <>
                <Clock size={14} color={colors.textMuted} />
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {booking.order_time}
                </Text>
              </>
            ) : null}
          </Row>

          {address.length > 0 ? (
            <Row gap={spacing.sm} align="flex-start">
              <MapPin size={14} color={colors.textMuted} />
              <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.flexText}>
                {address}
              </Text>
            </Row>
          ) : null}
        </View>
      </View>

      <View style={styles.footer}>
        <View>
          <Text variant="caption" tone="muted">
            Total
          </Text>
          <Text variant="price">{formatCurrency(booking.total_amount)}</Text>
        </View>

        <Row gap={spacing.xs} align="center">
          {pendingSync ? <Badge label="On this device" tone="neutral" /> : null}
          <Text variant="captionSemi" tone="brand">
            View details
          </Text>
          <ChevronRight size={16} color={colors.primary} />
        </Row>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    padding: spacing.base,
  },
  headerText: {
    flex: 1,
    gap: 1,
  },
  body: {
    gap: spacing.md,
    padding: spacing.base,
  },
  itemText: {
    flex: 1,
    gap: 1,
  },
  metaBlock: {
    backgroundColor: colors.canvas,
    borderRadius: spacing.md,
    gap: spacing.xs,
    padding: spacing.md,
  },
  flexText: {
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
});
