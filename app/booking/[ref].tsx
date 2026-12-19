import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarDays,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  PhoneCall,
  Star,
  User,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useCustomerBookings } from '@/api/queries';
import type { CustomerBooking } from '@/api/types';
import { ServiceImage } from '@/components/ServiceImage';
import { BookingTimeline } from '@/components/BookingTimeline';
import {
  Badge,
  Button,
  Card,
  Divider,
  ErrorState,
  Row,
  ScreenHeader,
  SectionHeader,
  Skeleton,
  Text,
  useToast,
} from '@/components/ui';
import { getBookingBucket, getPaymentMeta, getStatusMeta } from '@/lib/bookingStatus';
import { env, imageUrl } from '@/lib/env';
import { formatCurrency, formatDate, formatMobile, joinAddress, toAmount } from '@/lib/format';
import { localBookingToCustomerBooking, useLocalBookingsStore } from '@/store/localBookings';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

/**
 * One booking in full: progress, the services in it, when and where, and the
 * amount. Resolved from server history when a token is available, otherwise from
 * the copy cached on this device.
 */
export default function BookingDetailScreen() {
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ ref?: string }>();
  const bookingRef = params.ref ?? '';

  const bookingsToken = useSessionStore((state) => state.bookingsToken);
  const query = useCustomerBookings(bookingsToken);
  const localBookings = useLocalBookingsStore((state) => state.bookings);

  const booking = useMemo<CustomerBooking | null>(() => {
    const fromServer = (query.data?.bookings ?? []).find(
      (item) => item.order_ref_group === bookingRef,
    );
    if (fromServer) return fromServer;

    const local = localBookings.find((item) => item.ref === bookingRef);
    if (!local) return null;

    return localBookingToCustomerBooking(local);
  }, [bookingRef, localBookings, query.data?.bookings]);

  if (query.isPending && !booking) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Booking" />
        <View style={styles.loading}>
          <Skeleton width="60%" height={22} />
          <Skeleton width="100%" height={140} borderRadius={radius.lg} />
          <Skeleton width="100%" height={180} borderRadius={radius.lg} />
        </View>
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Booking" />
        <ErrorState
          title="Booking not found"
          message="We could not find this booking on this device. Verify your number to load your full history."
          onRetry={() => router.replace('/(tabs)/bookings')}
        />
      </View>
    );
  }

  const status = getStatusMeta(booking.order_status);
  const bucket = getBookingBucket(booking.order_status);
  const payment = getPaymentMeta(booking.order_payment_status);
  const fullAddress = joinAddress(
    booking.order_flat,
    booking.order_building,
    booking.order_address,
    booking.order_landmark,
  );
  const paidAmount = booking.items.reduce(
    (sum, item) => sum + toAmount(item.order_payment_amount),
    0,
  );

  const copyRef = async () => {
    await Clipboard.setStringAsync(booking.order_ref_group);
    toast.success('Booking reference copied.');
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={booking.order_ref_group}
        subtitle={`Booked on ${formatDate(booking.order_date)}`}
        right={<Badge label={status.label} tone={status.tone} />}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card>
          <SectionHeader title="Progress" />
          <BookingTimeline status={status} />
        </Card>

        <Card padded={false}>
          <View style={styles.cardHeader}>
            <Text variant="h4">
              {booking.items.length} service{booking.items.length === 1 ? '' : 's'}
            </Text>
          </View>
          <Divider />
          {booking.items.map((item, index) => (
            <View key={`${item.id}-${index}`}>
              <Row gap={spacing.md} align="center" style={styles.itemRow}>
                <ServiceImage
                  uri={imageUrl.service(item.service_image)}
                  width={52}
                  height={52}
                  borderRadius={radius.sm}
                />
                <View style={styles.itemText}>
                  <Text variant="bodySemi" numberOfLines={2}>
                    {item.order_service ?? item.order_custom ?? 'Service'}
                  </Text>
                  <Text variant="caption" tone="secondary" numberOfLines={2}>
                    {[item.order_service_sub, item.order_service_price_for]
                      .filter((part) => part && part !== 'null')
                      .join(' · ') || 'Details confirmed by our team'}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {item.order_ref}
                  </Text>
                </View>
                <Text variant="bodySemi">{formatCurrency(item.order_amount)}</Text>
              </Row>
              {index < booking.items.length - 1 ? <Divider inset /> : null}
            </View>
          ))}
        </Card>

        <Card>
          <SectionHeader title="Visit details" />

          <DetailRow
            icon={CalendarDays}
            label="Service date"
            value={formatDate(booking.order_service_date)}
          />
          {booking.order_time ? (
            <DetailRow icon={Clock} label="Arrival slot" value={booking.order_time} />
          ) : null}
          {fullAddress.length > 0 ? (
            <DetailRow icon={MapPin} label="Address" value={fullAddress} />
          ) : null}
          {booking.order_remarks && booking.order_remarks !== 'null' ? (
            <DetailRow icon={MessageSquare} label="Your note" value={booking.order_remarks} />
          ) : null}

          {booking.order_url && booking.order_url !== 'null' ? (
            <Button
              label="Open location in Maps"
              icon={ExternalLink}
              variant="outline"
              size="sm"
              onPress={() => void Linking.openURL(booking.order_url as string)}
              style={styles.mapButton}
            />
          ) : null}
        </Card>

        <Card>
          <SectionHeader title="Contact" />
          {booking.order_customer ? (
            <DetailRow icon={User} label="Name" value={booking.order_customer} />
          ) : null}
          {booking.order_customer_mobile ? (
            <DetailRow
              icon={PhoneCall}
              label="Mobile"
              value={`+91 ${formatMobile(booking.order_customer_mobile)}`}
            />
          ) : null}
          {booking.order_customer_email && booking.order_customer_email !== 'null' ? (
            <DetailRow icon={Mail} label="Email" value={booking.order_customer_email} />
          ) : null}
        </Card>

        <Card>
          <SectionHeader title="Payment" />

          <Row justify="space-between">
            <Text variant="body" tone="secondary">
              Booking total
            </Text>
            <Text variant="bodyMedium">{formatCurrency(booking.total_amount)}</Text>
          </Row>

          {paidAmount > 0 ? (
            <Row justify="space-between" style={styles.paymentRow}>
              <Text variant="body" tone="secondary">
                Paid so far
              </Text>
              <Text variant="bodyMedium" tone="success">
                {formatCurrency(paidAmount)}
              </Text>
            </Row>
          ) : null}

          <Divider style={styles.paymentDivider} />

          <Row justify="space-between" align="center">
            <Text variant="h4">Status</Text>
            <Badge label={payment.label} tone={payment.tone} />
          </Row>
        </Card>

        {bucket === 'completed' ? (
          <Card style={styles.rateCard}>
            <Row gap={spacing.md} align="center">
              <View style={styles.rateIcon}>
                <Star size={18} color={colors.primary} />
              </View>
              <View style={styles.rateText}>
                <Text variant="h4">How was the service?</Text>
                <Text variant="caption" tone="secondary">
                  Your review helps other customers and tells our team what to keep doing.
                </Text>
              </View>
            </Row>
            <Button
              label="Rate us on Google"
              icon={Star}
              onPress={() => void Linking.openURL(env.googleReviewUrl)}
              fullWidth
            />
          </Card>
        ) : null}

        <View style={styles.actions}>
          <Button label="Copy booking reference" icon={Copy} variant="outline" onPress={() => void copyRef()} fullWidth />
          <Button
            label="Call V3 Care about this booking"
            icon={PhoneCall}
            onPress={() => void Linking.openURL(`tel:+91${env.supportPhone}`)}
            fullWidth
          />
          {bucket === 'active' ? (
            <Text variant="caption" tone="muted" align="center" style={styles.changeNote}>
              To reschedule or cancel, call us and quote {booking.order_ref_group}.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <Row gap={spacing.md} align="flex-start" style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Icon size={15} color={colors.primary} />
      </View>
      <View style={styles.detailText}>
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        <Text variant="bodyMedium">{value}</Text>
      </View>
    </Row>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    gap: spacing.base,
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  loading: {
    gap: spacing.base,
    padding: spacing.base,
  },
  cardHeader: {
    padding: spacing.base,
  },
  itemRow: {
    padding: spacing.base,
  },
  itemText: {
    flex: 1,
    gap: 1,
  },
  detailRow: {
    marginTop: spacing.md,
  },
  detailIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  detailText: {
    flex: 1,
    gap: 1,
  },
  mapButton: {
    marginTop: spacing.base,
  },
  paymentRow: {
    marginTop: spacing.sm,
  },
  paymentDivider: {
    marginVertical: spacing.md,
  },
  rateCard: {
    gap: spacing.base,
  },
  rateIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  rateText: {
    flex: 1,
    gap: 1,
  },
  actions: {
    gap: spacing.md,
  },
  changeNote: {
    marginTop: spacing.xs,
  },
});
