import { useRouter } from 'expo-router';
import { CalendarCheck, ShieldCheck } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { friendlyMessage } from '@/api/client';
import { useCustomerBookings } from '@/api/queries';
import type { CustomerBooking } from '@/api/types';
import { BookingCard } from '@/components/BookingCard';
import { SupportRow } from '@/components/HomeSections';
import {
  BookingCardSkeleton,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  InlineNotice,
  Row,
  SkeletonList,
  Text,
  useToast,
} from '@/components/ui';
import { BOOKING_FILTERS, getBookingBucket } from '@/lib/bookingStatus';
import { formatMobile } from '@/lib/format';
import { localBookingToCustomerBooking, useLocalBookingsStore } from '@/store/localBookings';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme';

/**
 * Booking history.
 *
 * Server history needs the token issued by the customer-OTP endpoint, and that
 * endpoint only sends an OTP to numbers that already have bookings. A customer
 * who just placed their first booking therefore has no token yet, so bookings
 * placed on this device are cached locally and merged in here — the list is never
 * empty right after a booking.
 */
export default function BookingsScreen() {
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const verifiedMobile = useSessionStore((state) => state.verifiedMobile);
  const bookingsToken = useSessionStore((state) => state.bookingsToken);
  const setBookingsToken = useSessionStore((state) => state.setBookingsToken);

  const localBookings = useLocalBookingsStore((state) => state.bookings);
  const pruneKnown = useLocalBookingsStore((state) => state.pruneKnown);

  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>(
    'all',
  );

  const query = useCustomerBookings(bookingsToken);
  const serverBookings = query.data?.bookings ?? [];

  // A 401 means the 24-hour token has expired; drop it so the screen offers
  // verification again instead of showing a permanent error.
  useEffect(() => {
    if (query.data?.code === 401 && bookingsToken) {
      setBookingsToken(null);
      toast.info('Your session expired. Verify your number to see your full history.');
    }
  }, [bookingsToken, query.data?.code, setBookingsToken, toast]);

  // Once a booking comes back from the server, the local copy is redundant.
  useEffect(() => {
    if (serverBookings.length === 0) return;
    pruneKnown(serverBookings.map((booking) => booking.order_ref_group));
  }, [pruneKnown, serverBookings]);

  const localOnly = useMemo(() => {
    const serverRefs = new Set(serverBookings.map((booking) => booking.order_ref_group));
    return localBookings
      .filter((booking) => !serverRefs.has(booking.ref))
      .filter((booking) => !verifiedMobile || booking.mobile === verifiedMobile)
      .map(localBookingToCustomerBooking);
  }, [localBookings, serverBookings, verifiedMobile]);

  const allBookings = useMemo(
    () => [...localOnly, ...serverBookings],
    [localOnly, serverBookings],
  );

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return allBookings;
    return allBookings.filter((booking) => getBookingBucket(booking.order_status) === activeFilter);
  }, [activeFilter, allBookings]);

  const localRefs = useMemo(() => new Set(localOnly.map((b) => b.order_ref_group)), [localOnly]);

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <Text variant="h2">My bookings</Text>
      <Text variant="caption" tone="secondary">
        {verifiedMobile
          ? `Verified as +91 ${formatMobile(verifiedMobile)}`
          : 'Verify your number to see your bookings'}
      </Text>

      {allBookings.length > 0 ? (
        <Row gap={spacing.sm} wrap style={styles.filters}>
          {BOOKING_FILTERS.map((filter) => (
            <Chip
              key={filter.key}
              label={filter.label}
              selected={filter.key === activeFilter}
              onPress={() => setActiveFilter(filter.key)}
            />
          ))}
        </Row>
      ) : null}
    </View>
  );

  // Not verified on this device at all.
  if (!verifiedMobile) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.body}>
          <EmptyState
            icon={ShieldCheck}
            title="See your bookings"
            message="Verify your mobile number with a WhatsApp code and your bookings will show up here."
            actionLabel="Verify my number"
            onAction={() => router.push('/login')}
            secondaryActionLabel="Browse services"
            onSecondaryAction={() => router.push('/(tabs)/services')}
          />
        </View>
      </View>
    );
  }

  const isLoadingHistory = bookingsToken != null && query.isPending;

  return (
    <View style={styles.screen}>
      {header}

      {isLoadingHistory && allBookings.length === 0 ? (
        <View style={styles.body}>
          <SkeletonList count={3}>{() => <BookingCardSkeleton />}</SkeletonList>
        </View>
      ) : query.isError && allBookings.length === 0 ? (
        <ErrorState
          title="Could not load your bookings"
          message={friendlyMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(booking) => booking.order_ref_group}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.xxl },
          ]}
          showsVerticalScrollIndicator={false}
          refreshing={query.isRefetching}
          onRefresh={bookingsToken ? () => void query.refetch() : undefined}
          ListHeaderComponent={
            bookingsToken == null ? (
              <Card style={styles.verifyCard}>
                <Text variant="h4">See your full history</Text>
                <Text variant="body" tone="secondary">
                  Bookings placed on this device are shown below. Verify your number to load every
                  booking made with V3 Care, including ones placed over the phone.
                </Text>
                <Button
                  label="Load full history"
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/login', params: { mobile: verifiedMobile } })}
                  fullWidth
                  style={styles.verifyButton}
                />
              </Card>
            ) : query.isError ? (
              <View style={styles.notice}>
                <InlineNotice
                  message="We could not refresh your history just now. Showing what we have on this device."
                  tone="warning"
                />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon={CalendarCheck}
              title={
                activeFilter === 'all' ? 'No bookings yet' : `Nothing ${activeFilter} right now`
              }
              message={
                activeFilter === 'all'
                  ? 'Book a service and you will be able to track it here.'
                  : 'Try another filter to see your other bookings.'
              }
              {...(activeFilter === 'all'
                ? {
                    actionLabel: 'Browse services',
                    onAction: () => router.push('/(tabs)/services'),
                  }
                : {})}
            />
          }
          ListFooterComponent={
            filtered.length > 0 ? (
              <View style={styles.footer}>
                <SupportRow />
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <BookingCard
              booking={item}
              pendingSync={localRefs.has(item.order_ref_group)}
              onPress={() =>
                router.push({
                  pathname: '/booking/[ref]',
                  params: { ref: item.order_ref_group },
                })
              }
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  header: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.base,
  },
  filters: {
    marginTop: spacing.md,
  },
  body: {
    gap: spacing.md,
    padding: spacing.base,
  },
  list: {
    gap: spacing.md,
    padding: spacing.base,
  },
  verifyCard: {
    gap: spacing.sm,
  },
  verifyButton: {
    marginTop: spacing.sm,
  },
  notice: {
    marginBottom: spacing.xs,
  },
  footer: {
    paddingTop: spacing.md,
  },
});
