import { useFocusEffect, useRouter } from 'expo-router';
import {
  Building2,
  CalendarDays,
  CircleCheck,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Signpost,
  User,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { friendlyMessage } from '@/api/client';
import { reportAbandonedBooking } from '@/api/endpoints';
import { useCreateBooking, useTimeSlots } from '@/api/queries';
import { useCartPricing } from '@/api/useCartPricing';
import { AddressSearchSheet } from '@/components/AddressSearchSheet';
import { DateStrip } from '@/components/DateStrip';
import { SlotPicker } from '@/components/SlotPicker';
import {
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  InlineNotice,
  Input,
  PressableScale,
  Row,
  ScreenHeader,
  SectionHeader,
  StickyFooter,
  Text,
  useFooterSpacing,
  useToast,
} from '@/components/ui';
import { buildDateOptions, isSlotBookable, toApiDate } from '@/lib/dates';
import { buildBookingLines } from '@/lib/booking';
import { formatCurrency, formatMobile } from '@/lib/format';
import type { ResolvedAddress } from '@/lib/geo';
import { isValidEmail, isValidMobile, isValidName, sanitizeMobile } from '@/lib/validators';
import { cartTotals, useCartStore } from '@/store/cart';
import { useLocalBookingsStore } from '@/store/localBookings';
import { selectDefaultAddress, useSessionStore, type SavedAddress } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

type FormErrors = Partial<
  Record<'name' | 'mobile' | 'email' | 'address' | 'flat' | 'date' | 'slot', string>
>;

/**
 * Checkout.
 *
 * One screen, four blocks: when, where, who, and the summary. It is a single
 * scroll rather than a wizard because every field is short and the total has to
 * stay visible — picking a weekend date can change the price, and that is easier
 * to understand when the amount is on screen.
 */
export default function CheckoutScreen() {
  const router = useRouter();
  const toast = useToast();
  const footerSpacing = useFooterSpacing(120);

  const city = useSessionStore((state) => state.city);
  const profile = useSessionStore((state) => state.profile);
  const verifiedMobile = useSessionStore((state) => state.verifiedMobile);
  const updateProfile = useSessionStore((state) => state.updateProfile);
  const saveAddress = useSessionStore((state) => state.saveAddress);
  const setDefaultAddress = useSessionStore((state) => state.setDefaultAddress);
  const addresses = useSessionStore((state) => state.addresses);
  const storedDefault = useSessionStore(selectDefaultAddress);

  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);
  const cacheBooking = useLocalBookingsStore((state) => state.add);

  const dateOptions = useMemo(() => buildDateOptions(21), []);
  // Default to tomorrow: same-day slots are often already past, and this is the
  // date most customers pick anyway.
  const [serviceDate, setServiceDate] = useState(
    () => dateOptions[1]?.value ?? toApiDate(new Date()),
  );
  const [timeSlot, setTimeSlot] = useState('');

  const [name, setName] = useState(profile?.name ?? '');
  const [mobile, setMobile] = useState(sanitizeMobile(profile?.mobile ?? verifiedMobile ?? ''));
  const [email, setEmail] = useState(profile?.email ?? '');
  const [remarks, setRemarks] = useState('');

  const [address, setAddress] = useState(storedDefault?.formattedAddress ?? '');
  const [mapsUrl, setMapsUrl] = useState(storedDefault?.mapsUrl ?? '');
  const [locality, setLocality] = useState(storedDefault?.locality ?? '');
  const [subLocality, setSubLocality] = useState(storedDefault?.subLocality ?? '');
  const [pincode, setPincode] = useState(storedDefault?.pincode ?? '');
  const [flat, setFlat] = useState(storedDefault?.flat ?? '');
  const [building, setBuilding] = useState(storedDefault?.building ?? '');
  const [landmark, setLandmark] = useState(storedDefault?.landmark ?? '');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    storedDefault?.id ?? null,
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [searchVisible, setSearchVisible] = useState(false);

  const totals = cartTotals(items);
  const pricing = useCartPricing(serviceDate, city?.branchId ?? null);
  const slotsQuery = useTimeSlots();
  const createBooking = useCreateBooking();

  /** Set once the customer taps Confirm and verification is still needed. */
  const awaitingVerificationRef = useRef(false);
  const submittingRef = useRef(false);

  const slots = slotsQuery.data ?? [];

  // Keep the chosen slot valid: switching to today can make an evening slot the
  // only bookable one, and a stale selection would fail server-side.
  useEffect(() => {
    if (slots.length === 0) return;
    const stillBookable = timeSlot.length > 0 && isSlotBookable(timeSlot, serviceDate);
    if (stillBookable) return;
    const firstBookable = slots.find((slot) => isSlotBookable(slot, serviceDate));
    setTimeSlot(firstBookable ?? '');
  }, [serviceDate, slots, timeSlot]);

  const applyResolvedAddress = (resolved: ResolvedAddress) => {
    setAddress(resolved.formattedAddress);
    setMapsUrl(resolved.mapsUrl);
    setLocality(resolved.locality);
    setSubLocality(resolved.subLocality);
    setPincode(resolved.pincode);
    setSelectedAddressId(null);
    setErrors((current) => ({ ...current, address: undefined }));
  };

  const applySavedAddress = (saved: SavedAddress) => {
    setAddress(saved.formattedAddress);
    setMapsUrl(saved.mapsUrl);
    setLocality(saved.locality);
    setSubLocality(saved.subLocality);
    setPincode(saved.pincode);
    setFlat(saved.flat);
    setBuilding(saved.building);
    setLandmark(saved.landmark);
    setSelectedAddressId(saved.id);
    setErrors((current) => ({ ...current, address: undefined, flat: undefined }));
  };

  const validate = useCallback((): FormErrors => {
    const next: FormErrors = {};
    if (!isValidName(name)) next.name = 'Please enter your name.';
    if (!isValidMobile(mobile)) next.mobile = 'Enter a valid 10-digit mobile number.';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (address.trim().length < 6) next.address = 'Please add your service address.';
    if (flat.trim().length === 0) next.flat = 'House or flat number is needed.';
    if (serviceDate.length === 0) next.date = 'Pick a service date.';
    if (timeSlot.length === 0 && slots.length > 0) next.slot = 'Pick an arrival slot.';
    return next;
  }, [address, email, flat, mobile, name, serviceDate, slots.length, timeSlot]);

  const submitBooking = useCallback(async () => {
    if (submittingRef.current) return;
    if (!city) {
      toast.error('Please choose your city first.');
      return;
    }
    if (items.length === 0) return;

    submittingRef.current = true;

    try {
      const lines = buildBookingLines(items, {
        branchId: city.branchId,
        customerName: name,
        customerMobile: mobile,
        customerEmail: email,
        serviceDate,
        timeSlot,
        address,
        mapsUrl,
        locality: locality || city.cityName,
        subLocality,
        flat,
        building,
        landmark,
        remarks,
      });

      const result = await createBooking.mutateAsync(lines);

      if (!result.ok || !result.bookingRef) {
        toast.error(result.message || 'We could not confirm the booking. Please try again.');
        // The number is verified but no booking was created, so flag the lead.
        void reportAbandonedBooking(mobile);
        return;
      }

      // Persist what the customer will want to see next.
      updateProfile({ name, mobile, email });

      const saved = saveAddress({
        ...(selectedAddressId ? { id: selectedAddressId } : {}),
        label: building.trim().length > 0 ? building.trim() : 'Home',
        formattedAddress: address,
        flat,
        building,
        landmark,
        locality,
        subLocality,
        mapsUrl,
        pincode,
      });
      setDefaultAddress(saved.id);

      cacheBooking({
        ref: result.bookingRef,
        placedAt: new Date().toISOString(),
        mobile,
        customerName: name,
        serviceDate,
        timeSlot,
        address: [flat, building, address].filter((part) => part.trim().length > 0).join(', '),
        total: totals.payable,
        lines: items.map((item) => ({
          serviceName: item.serviceName,
          serviceSubName: item.serviceSubName,
          priceFor: item.priceFor,
          amount: item.amount,
        })),
      });

      clearCart();

      router.replace({
        pathname: '/booking-success',
        params: {
          ref: result.bookingRef,
          total: `${totals.payable}`,
          date: serviceDate,
          slot: timeSlot,
        },
      });
    } catch (caught) {
      toast.error(friendlyMessage(caught));
      void reportAbandonedBooking(mobile);
    } finally {
      submittingRef.current = false;
    }
  }, [
    address,
    building,
    cacheBooking,
    city,
    clearCart,
    createBooking,
    email,
    flat,
    items,
    landmark,
    locality,
    mapsUrl,
    mobile,
    name,
    pincode,
    remarks,
    router,
    saveAddress,
    selectedAddressId,
    serviceDate,
    setDefaultAddress,
    subLocality,
    timeSlot,
    toast,
    totals.payable,
  ]);

  const handleConfirm = () => {
    const found = validate();
    setErrors(found);

    if (Object.keys(found).length > 0) {
      toast.error('Please complete the highlighted fields.');
      return;
    }

    // The amount on screen is still the previous date's until this settles, and
    // that amount is what gets sent as the order total.
    if (pricing.isFetching) {
      toast.info('Updating prices for this date. Please try again in a moment.');
      return;
    }

    // Verification is asked for here, at the last step, rather than at app start.
    if (verifiedMobile !== mobile) {
      awaitingVerificationRef.current = true;
      router.push({ pathname: '/login', params: { mobile, reason: 'checkout' } });
      return;
    }

    void submitBooking();
  };

  /**
   * Continues the booking after the verification modal closes, so the customer
   * does not have to tap Confirm a second time.
   */
  useFocusEffect(
    useCallback(() => {
      if (!awaitingVerificationRef.current) return;
      // Clear the flag either way: if the customer backed out of verification,
      // a later return to this screen must not submit behind their back.
      awaitingVerificationRef.current = false;
      if (verifiedMobile !== mobile) return;
      void submitBooking();
    }, [mobile, submitBooking, verifiedMobile]),
  );

  if (items.length === 0) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Checkout" />
        <EmptyState
          title="Nothing to book"
          message="Your cart is empty. Add a service and come back to confirm the booking."
          actionLabel="Browse services"
          onAction={() => router.replace('/(tabs)/services')}
        />
      </View>
    );
  }

  const isSubmitting = createBooking.isPending;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Confirm your booking"
        subtitle={`${totals.count} service${totals.count === 1 ? '' : 's'}${city ? ` · ${city.cityName}` : ''}`}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: footerSpacing }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ---------------------------------------------------------- when */}
          <View style={styles.section}>
            <SectionHeader title="When should we come?" subtitle="Weekend rates apply on Sat & Sun" />

            <Card padded={false} style={styles.dateCard}>
              <DateStrip options={dateOptions} selected={serviceDate} onSelect={setServiceDate} />
            </Card>

            {errors.date ? (
              <Text variant="caption" tone="danger" style={styles.fieldError}>
                {errors.date}
              </Text>
            ) : null}

            <View style={styles.slotBlock}>
              <Row justify="space-between" align="center" style={styles.slotHeader}>
                <Text variant="captionSemi" tone="secondary">
                  Arrival slot
                </Text>
                {pricing.isFetching ? (
                  <Text variant="caption" tone="muted">
                    Updating prices…
                  </Text>
                ) : null}
              </Row>

              <SlotPicker
                slots={slots}
                selected={timeSlot}
                serviceDate={serviceDate}
                loading={slotsQuery.isPending}
                onSelect={(slot) => {
                  setTimeSlot(slot);
                  setErrors((current) => ({ ...current, slot: undefined }));
                }}
              />

              {errors.slot ? (
                <Text variant="caption" tone="danger" style={styles.fieldError}>
                  {errors.slot}
                </Text>
              ) : null}
            </View>

            {totals.hasSurgePricing ? (
              <View style={styles.notice}>
                <InlineNotice
                  message="This date uses a weekend or holiday rate card, so the total below is updated for it."
                  tone="info"
                />
              </View>
            ) : null}

            {pricing.isError ? (
              <View style={styles.notice}>
                <InlineNotice
                  message="We could not refresh prices for this date. Our team will confirm the final amount before the visit."
                  tone="warning"
                />
              </View>
            ) : null}
          </View>

          {/* --------------------------------------------------------- where */}
          <View style={styles.section}>
            <SectionHeader title="Where should we come?" />

            {addresses.length > 0 ? (
              <View style={styles.savedRow}>
                {addresses.slice(0, 4).map((saved) => (
                  <Chip
                    key={saved.id}
                    label={saved.label || 'Saved address'}
                    icon={MapPin}
                    selected={saved.id === selectedAddressId}
                    onPress={() => applySavedAddress(saved)}
                  />
                ))}
              </View>
            ) : null}

            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={address ? 'Change service address' : 'Add service address'}
              onPress={() => setSearchVisible(true)}
              activeScale={0.99}
              style={[
                styles.addressBox,
                errors.address ? { borderColor: colors.danger } : null,
              ].filter(Boolean) as never}
            >
              <View style={styles.addressIcon}>
                <MapPin size={18} color={colors.primary} />
              </View>
              <View style={styles.addressText}>
                {address.length > 0 ? (
                  <>
                    <Text variant="bodySemi" numberOfLines={2}>
                      {address}
                    </Text>
                    <Row gap={spacing.xs} align="center">
                      <Text variant="caption" tone="brand">
                        Change
                      </Text>
                      <Pencil size={11} color={colors.primary} />
                    </Row>
                  </>
                ) : (
                  <>
                    <Text variant="bodySemi">Add your address</Text>
                    <Text variant="caption" tone="secondary">
                      Search your area or use your current location
                    </Text>
                  </>
                )}
              </View>
            </PressableScale>

            {errors.address ? (
              <Text variant="caption" tone="danger" style={styles.fieldError}>
                {errors.address}
              </Text>
            ) : null}

            <View style={styles.fieldGroup}>
              <Input
                label="House / flat number"
                icon={Building2}
                placeholder="e.g. B-704"
                value={flat}
                onChangeText={(value) => {
                  setFlat(value);
                  setErrors((current) => ({ ...current, flat: undefined }));
                }}
                error={errors.flat ?? null}
                required
              />
              <Input
                label="Building or society"
                icon={Building2}
                placeholder="e.g. Prestige Shantiniketan"
                value={building}
                onChangeText={setBuilding}
              />
              <Input
                label="Landmark"
                icon={Signpost}
                placeholder="e.g. opposite the community park"
                value={landmark}
                onChangeText={setLandmark}
                hint="Helps our professional find you faster."
              />
            </View>
          </View>

          {/* ----------------------------------------------------------- who */}
          <View style={styles.section}>
            <SectionHeader title="Your details" />

            <View style={styles.fieldGroup}>
              <Input
                label="Full name"
                icon={User}
                placeholder="Your name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
                autoCapitalize="words"
                error={errors.name ?? null}
                required
              />

              <Input
                label="Mobile number"
                icon={Phone}
                prefix="+91"
                placeholder="10-digit number"
                keyboardType="number-pad"
                value={mobile}
                onChangeText={(value) => {
                  setMobile(sanitizeMobile(value));
                  setErrors((current) => ({ ...current, mobile: undefined }));
                }}
                maxLength={10}
                error={errors.mobile ?? null}
                required
                {...(verifiedMobile === mobile && isValidMobile(mobile)
                  ? {
                      trailing: <Badge label="Verified" tone="success" icon={CircleCheck} />,
                    }
                  : { hint: 'We will send a WhatsApp code to confirm this number.' })}
              />

              <Input
                label="Email address"
                icon={Mail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setErrors((current) => ({ ...current, email: undefined }));
                }}
                error={errors.email ?? null}
                required
                hint="Your invoice and booking confirmation are emailed here."
              />

              <Input
                label="Anything we should know?"
                icon={MessageSquare}
                placeholder="Pets at home, parking instructions, specific areas to focus on…"
                value={remarks}
                onChangeText={setRemarks}
                multiline
                multilineRows={3}
              />
            </View>
          </View>

          {/* ------------------------------------------------------- summary */}
          <View style={styles.section}>
            <SectionHeader title="Booking summary" />

            <Card>
              {items.map((item, index) => (
                <View key={item.key}>
                  <Row justify="space-between" align="flex-start" gap={spacing.md}>
                    <View style={styles.summaryText}>
                      <Text variant="bodyMedium" numberOfLines={2}>
                        {item.serviceName}
                      </Text>
                      <Text variant="caption" tone="secondary" numberOfLines={1}>
                        {[item.serviceSubName, item.priceFor]
                          .filter((part) => part.length > 0)
                          .join(' · ')}
                      </Text>
                    </View>
                    <Text variant="bodySemi">{formatCurrency(item.amount)}</Text>
                  </Row>
                  {index < items.length - 1 ? <Divider style={styles.summaryDivider} /> : null}
                </View>
              ))}

              <Divider style={styles.summaryDivider} />

              <Row justify="space-between">
                <Text variant="body" tone="secondary">
                  Item total
                </Text>
                <Text variant="bodyMedium">{formatCurrency(totals.listTotal)}</Text>
              </Row>

              {totals.savings > 0 ? (
                <Row justify="space-between" style={styles.summaryRow}>
                  <Text variant="body" tone="success">
                    Discount
                  </Text>
                  <Text variant="bodyMedium" tone="success">
                    −{formatCurrency(totals.savings)}
                  </Text>
                </Row>
              ) : null}

              <Divider style={styles.summaryDivider} />

              <Row justify="space-between">
                <Text variant="h4">Amount payable</Text>
                <Text variant="price">{formatCurrency(totals.payable)}</Text>
              </Row>

              <Row gap={spacing.sm} align="center" style={styles.payLater}>
                <CalendarDays size={14} color={colors.success} />
                <Text variant="caption" tone="success" style={styles.flexText}>
                  Pay after the service is completed. No advance needed.
                </Text>
              </Row>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <StickyFooter>
        <Row justify="space-between" align="center" style={styles.footerRow}>
          <View style={styles.footerText}>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {verifiedMobile === mobile && isValidMobile(mobile)
                ? `Confirming for +91 ${formatMobile(mobile)}`
                : 'One WhatsApp code to confirm'}
            </Text>
            <Text variant="priceLg">{formatCurrency(totals.payable)}</Text>
          </View>
          <Button
            label={isSubmitting ? 'Confirming' : 'Confirm booking'}
            size="lg"
            loading={isSubmitting}
            onPress={handleConfirm}
          />
        </Row>
      </StickyFooter>

      <AddressSearchSheet
        visible={searchVisible}
        onClose={() => setSearchVisible(false)}
        onResolved={applyResolvedAddress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingTop: spacing.base,
  },
  section: {
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.base,
  },
  dateCard: {
    paddingVertical: spacing.sm,
  },
  slotBlock: {
    marginTop: spacing.base,
  },
  slotHeader: {
    marginBottom: spacing.sm,
  },
  notice: {
    marginTop: spacing.md,
  },
  savedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  addressBox: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 68,
    padding: spacing.md,
  },
  addressIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  addressText: {
    flex: 1,
    gap: 2,
  },
  fieldGroup: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  fieldError: {
    marginTop: spacing.xs,
  },
  summaryText: {
    flex: 1,
    gap: 1,
  },
  summaryDivider: {
    marginVertical: spacing.md,
  },
  summaryRow: {
    marginTop: spacing.sm,
  },
  payLater: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.sm,
    marginTop: spacing.base,
    padding: spacing.md,
  },
  flexText: {
    flex: 1,
  },
  footerRow: {
    gap: spacing.md,
  },
  footerText: {
    flex: 1,
  },
});
