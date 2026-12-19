import { useRouter } from 'expo-router';
import {
  Check,
  CircleAlert,
  Clock,
  PhoneCall,
  ShoppingCart,
  Users,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import * as Linking from 'expo-linking';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { PriceOptionRow } from './PriceOptionRow';
import { SeatSelector } from './SeatSelector';
import { ServiceImage } from './ServiceImage';
import { friendlyMessage } from '@/api/client';
import { useServiceDetails, useServicePrices } from '@/api/queries';
import type { ServicePrice } from '@/api/types';
import {
  Accordion,
  Badge,
  Button,
  Card,
  ErrorState,
  InlineNotice,
  Row,
  SectionHeader,
  Skeleton,
  StickyFooter,
  Text,
  useFooterSpacing,
  useToast,
} from '@/components/ui';
import { todayApiDate } from '@/lib/dates';
import { env, imageUrl } from '@/lib/env';
import { discountPercent, formatCurrency, parseIncludes, stripHtml, toAmount } from '@/lib/format';
import { resolveSeatPricing, seatLabel, seatPriceIdentifier } from '@/lib/seatPricing';
import { resolveServiceEstimate } from '@/lib/serviceMeta';
import { cartItemKey, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

/**
 * Pricing and details for one service, optionally narrowed to a sub-service.
 *
 * Shared by `/service/[slug]` (services with no sub-services) and
 * `/service/[slug]/[sub]`, so the two paths cannot drift apart.
 *
 * Prices are requested for today's date. The final amount is re-checked against
 * the chosen service date at checkout, because weekend and holiday rate cards
 * are applied server-side.
 */
export function ServicePricingView({
  serviceSlug,
  serviceSubSlug,
  fallbackTitle,
  categoryName,
}: {
  serviceSlug: string;
  serviceSubSlug?: string;
  fallbackTitle?: string;
  categoryName?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const footerSpacing = useFooterSpacing(112);

  const city = useSessionStore((state) => state.city);
  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);

  const pricesQuery = useServicePrices({
    serviceSlug,
    ...(serviceSubSlug ? { serviceSubSlug } : {}),
    branchId: city?.branchId ?? null,
    serviceDate: todayApiDate(),
  });
  const detailsQuery = useServiceDetails(serviceSlug, serviceSubSlug);

  const service = pricesQuery.data?.service ?? null;
  const serviceSub = pricesQuery.data?.serviceSub ?? null;
  const prices = pricesQuery.data?.serviceprice ?? [];

  /**
   * A service with sub-services returns every sub-service's rows when no sub is
   * requested. Showing all of them mixes packages that belong to different
   * variants, so narrow to the first sub-service present and let the customer
   * pick the variant on the previous screen.
   */
  const visiblePrices = useMemo<ServicePrice[]>(() => {
    if (prices.length === 0) return [];
    if (serviceSubSlug) return prices;

    const firstSubId = prices[0]?.service_sub_id ?? null;
    if (firstSubId == null) return prices;
    return prices.filter((price) => (price.service_sub_id ?? null) === firstSubId);
  }, [prices, serviceSubSlug]);

  const seatPricing = resolveSeatPricing({
    serviceName: service?.service ?? fallbackTitle,
    subServiceName: serviceSub?.service_sub ?? serviceSubSlug,
    hasPriceRows: visiblePrices.length > 0,
  });

  const [selectedPriceId, setSelectedPriceId] = useState<number | null>(null);
  const [seatCount, setSeatCount] = useState(seatPricing?.minSeats ?? 3);

  // Default to the first (cheapest listed) package once prices arrive.
  useEffect(() => {
    if (visiblePrices.length > 0 && selectedPriceId == null) {
      setSelectedPriceId(visiblePrices[0]?.id ?? null);
    }
  }, [selectedPriceId, visiblePrices]);

  useEffect(() => {
    if (seatPricing) setSeatCount((current) => Math.max(current, seatPricing.minSeats));
  }, [seatPricing]);

  const selectedPrice = visiblePrices.find((price) => price.id === selectedPriceId) ?? null;

  const payable = seatPricing
    ? seatCount * seatPricing.pricePerSeat
    : toAmount(selectedPrice?.service_price_amount);
  const listTotal = seatPricing
    ? seatCount * seatPricing.ratePerSeat
    : toAmount(selectedPrice?.service_price_rate);
  const savings = discountPercent(listTotal, payable);

  const variantLabel = seatPricing
    ? seatLabel(seatCount)
    : (selectedPrice?.service_price_for ?? '');

  const itemKey = cartItemKey({
    serviceId: service?.id ?? 0,
    serviceSubId: serviceSub?.id ?? null,
    priceFor: variantLabel,
  });
  const alreadyInCart = cartItems.some((item) => item.key === itemKey);

  const includes = parseIncludes(detailsQuery.data?.serviceIncludes?.service_includes);
  const faqs = detailsQuery.data?.serviceFAQ ?? [];
  const detailCards = detailsQuery.data?.serviceDetails ?? [];
  const estimate = resolveServiceEstimate({
    serviceName: service?.service ?? fallbackTitle,
    subServiceName: serviceSub?.service_sub ?? serviceSubSlug,
    ...(categoryName ? { categoryName } : {}),
  });
  const about = stripHtml(service?.service_meta_full_length);

  const handleAddToCart = () => {
    if (!city) {
      toast.error('Please choose your city first.');
      router.push('/city');
      return;
    }
    if (!service) {
      toast.error('This service could not be loaded. Please try again.');
      return;
    }
    if (!seatPricing && !selectedPrice) {
      toast.error('Please choose a package first.');
      return;
    }

    addItem(
      {
        key: itemKey,
        priceId: seatPricing
          ? seatPriceIdentifier(seatCount, visiblePrices)
          : `${selectedPrice?.id ?? ''}`,
        serviceId: service.id,
        serviceName: service.service,
        serviceSlug,
        serviceImage: service.service_image,
        serviceSubId: serviceSub?.id ?? null,
        serviceSubName: serviceSub?.service_sub ?? '',
        serviceSubSlug: serviceSubSlug ?? '',
        priceFor: variantLabel,
        rate: listTotal,
        amount: payable,
        statusLabel: selectedPrice?.status_label ?? visiblePrices[0]?.status_label ?? null,
        isSeatBased: seatPricing != null,
        seatCount: seatPricing ? seatCount : null,
      },
      city.branchId,
    );

    toast.success('Added to cart.');
  };

  if (pricesQuery.isPending) {
    return <PricingSkeleton />;
  }

  if (pricesQuery.isError) {
    return (
      <ErrorState
        title="Could not load this service"
        message={friendlyMessage(pricesQuery.error)}
        onRetry={() => void pricesQuery.refetch()}
      />
    );
  }

  // An empty price list means the CRM has no active rate for this branch, which
  // is how the API expresses "we do not run this service in your city yet".
  if (visiblePrices.length === 0) {
    return (
      <ScrollView contentContainerStyle={styles.unavailable}>
        <ErrorState
          title={`Not available in ${city?.cityName ?? 'your city'} yet`}
          message={`${service?.service ?? fallbackTitle ?? 'This service'} is not live here at the moment. Our team can still arrange a visit, or you can pick another city.`}
        />
        <View style={styles.unavailableActions}>
          <Button
            label="Call V3 Care"
            icon={PhoneCall}
            onPress={() => void Linking.openURL(`tel:+91${env.supportPhone}`)}
            fullWidth
          />
          <Button
            label="Change city"
            variant="outline"
            onPress={() => router.push('/city')}
            fullWidth
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: footerSpacing }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={pricesQuery.isRefetching}
            onRefresh={() => void pricesQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.hero}>
          <ServiceImage
            uri={imageUrl.service(service?.service_image ?? null)}
            height={180}
            borderRadius={0}
          />
          <View style={styles.heroBody}>
            <Text variant="h2">{service?.service ?? fallbackTitle}</Text>
            {serviceSub?.service_sub ? (
              <Text variant="bodyMedium" tone="brand">
                {serviceSub.service_sub}
              </Text>
            ) : null}
            {service?.service_meta_description ? (
              <Text variant="body" tone="secondary">
                {stripHtml(service.service_meta_description)}
              </Text>
            ) : null}
            <Row gap={spacing.sm} wrap style={styles.heroBadges}>
              <Badge label="Verified professionals" tone="brand" icon={Check} />
              <Badge label="Pay after service" tone="success" />
            </Row>
          </View>
        </View>

        {estimate ? (
          <View style={styles.section}>
            <Card style={styles.estimateCard}>
              <Row gap={spacing.md} align="flex-start" style={styles.estimateRow}>
                <View style={styles.estimateIcon}>
                  <Clock size={16} color={colors.primary} />
                </View>
                <View style={styles.estimateText}>
                  <Text variant="captionSemi" tone="secondary">
                    Approximate time
                  </Text>
                  <Text variant="bodySemi">{estimate.time}</Text>
                  {estimate.timeNote ? (
                    <Text variant="caption" tone="muted">
                      {estimate.timeNote}
                    </Text>
                  ) : null}
                </View>
              </Row>

              <Row gap={spacing.md} align="flex-start">
                <View style={styles.estimateIcon}>
                  <Users size={16} color={colors.primary} />
                </View>
                <View style={styles.estimateText}>
                  <Text variant="captionSemi" tone="secondary">
                    Team size
                  </Text>
                  <Text variant="bodySemi">{estimate.manpower}</Text>
                  {estimate.manpowerNote ? (
                    <Text variant="caption" tone="muted">
                      {estimate.manpowerNote}
                    </Text>
                  ) : null}
                </View>
              </Row>
            </Card>
          </View>
        ) : null}

        <View style={styles.section}>
          {seatPricing ? (
            <>
              <SectionHeader
                title="Choose your sofa size"
                subtitle="Priced per seat, so you only pay for what you have"
              />
              <SeatSelector pricing={seatPricing} seatCount={seatCount} onChange={setSeatCount} />
            </>
          ) : (
            <>
              <SectionHeader
                title="Choose a package"
                subtitle={`${visiblePrices.length} option${visiblePrices.length === 1 ? '' : 's'} available`}
              />
              <View style={styles.priceList}>
                {visiblePrices.map((price) => (
                  <PriceOptionRow
                    key={price.id}
                    price={price}
                    selected={price.id === selectedPriceId}
                    onPress={() => setSelectedPriceId(price.id)}
                  />
                ))}
              </View>
            </>
          )}

          {visiblePrices[0]?.status_label === 'Weekend' ||
          visiblePrices[0]?.status_label === 'Holiday' ? (
            <View style={styles.notice}>
              <InlineNotice
                message={`${visiblePrices[0]?.status_label} rates are shown. Prices update when you pick a service date at checkout.`}
                tone="info"
              />
            </View>
          ) : null}
        </View>

        {includes.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="What is included" />
            <Card>
              <View style={styles.includeList}>
                {includes.map((item, index) => (
                  <Row key={`${item}-${index}`} gap={spacing.sm} align="flex-start">
                    <View style={styles.tick}>
                      <Check size={11} color={colors.success} strokeWidth={3} />
                    </View>
                    <Text variant="body" style={styles.includeText}>
                      {item}
                    </Text>
                  </Row>
                ))}
              </View>
            </Card>
          </View>
        ) : null}

        {detailCards.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="How we do it" />
            <View style={styles.detailList}>
              {detailCards.map((card) => {
                const body = stripHtml(card.serviceDetails);
                return (
                  <Card key={card.id}>
                    <Text variant="bodySemi">{card.serviceDetails_name}</Text>
                    {body.length > 0 ? (
                      <Text variant="body" tone="secondary" style={styles.detailBody}>
                        {body}
                      </Text>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          </View>
        ) : null}

        {faqs.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Common questions" />
            <Card padded={false} style={styles.faqCard}>
              {faqs.map((faq, index) => (
                <Accordion
                  key={`${faq.service_faq_heading}-${index}`}
                  title={faq.service_faq_heading}
                  defaultOpen={index === 0}
                >
                  <Text variant="body" tone="secondary">
                    {stripHtml(faq.service_faq_description)}
                  </Text>
                </Accordion>
              ))}
            </Card>
          </View>
        ) : null}

        {about.length > 0 ? (
          <View style={styles.section}>
            <Card padded={false} style={styles.faqCard}>
              <Accordion title="About this service">
                <Text variant="body" tone="secondary">
                  {about}
                </Text>
              </Accordion>
            </Card>
          </View>
        ) : null}

        <View style={styles.section}>
          <Row gap={spacing.sm} align="center" style={styles.helpRow}>
            <CircleAlert size={15} color={colors.textMuted} />
            <Text variant="caption" tone="muted" style={styles.helpText}>
              Need something not listed here? Call us and we will quote it for you.
            </Text>
          </Row>
        </View>
      </ScrollView>

      <StickyFooter>
        <Row justify="space-between" align="center" style={styles.footerRow}>
          <View>
            <Row gap={spacing.sm} align="baseline">
              <Text variant="priceLg">{formatCurrency(payable)}</Text>
              {listTotal > payable ? (
                <Text variant="caption" tone="muted" style={styles.struck}>
                  {formatCurrency(listTotal)}
                </Text>
              ) : null}
            </Row>
            <Text variant="caption" tone={savings > 0 ? 'success' : 'secondary'} numberOfLines={1}>
              {savings > 0 ? `You save ${savings}%` : variantLabel || 'Select a package'}
            </Text>
          </View>

          {alreadyInCart ? (
            <Row gap={spacing.sm}>
              <Button
                label="View cart"
                variant="outline"
                icon={ShoppingCart}
                onPress={() => router.push('/cart')}
              />
              <Button label="Book now" onPress={() => router.push('/checkout')} />
            </Row>
          ) : (
            <Button
              label="Add to cart"
              icon={ShoppingCart}
              size="lg"
              onPress={handleAddToCart}
              disabled={!seatPricing && !selectedPrice}
            />
          )}
        </Row>
      </StickyFooter>
    </View>
  );
}

function PricingSkeleton() {
  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={false}>
      <Skeleton width="100%" height={180} borderRadius={0} />
      <View style={styles.skeletonBody}>
        <Skeleton width="70%" height={24} />
        <Skeleton width="45%" height={16} />
        <Skeleton width="100%" height={40} />
      </View>
      <View style={styles.section}>
        <Skeleton width="40%" height={18} />
        <View style={styles.skeletonPrices}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} width="100%" height={72} borderRadius={radius.md} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  hero: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.xl,
  },
  heroBody: {
    gap: spacing.sm,
    padding: spacing.base,
  },
  heroBadges: {
    marginTop: spacing.xs,
  },
  section: {
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.base,
  },
  estimateCard: {
    gap: spacing.base,
  },
  estimateRow: {
    borderBottomColor: colors.borderSoft,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.base,
  },
  estimateIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  estimateText: {
    flex: 1,
    gap: 1,
  },
  priceList: {
    gap: spacing.sm,
  },
  notice: {
    marginTop: spacing.md,
  },
  includeList: {
    gap: spacing.md,
  },
  tick: {
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    height: 18,
    justifyContent: 'center',
    marginTop: 2,
    width: 18,
  },
  includeText: {
    flex: 1,
  },
  detailList: {
    gap: spacing.md,
  },
  detailBody: {
    marginTop: spacing.xs,
  },
  faqCard: {
    paddingHorizontal: spacing.base,
  },
  helpRow: {
    alignItems: 'center',
  },
  helpText: {
    flex: 1,
  },
  footerRow: {
    gap: spacing.md,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  unavailable: {
    paddingBottom: spacing.xxl,
  },
  unavailableActions: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  skeletonBody: {
    gap: spacing.md,
    padding: spacing.base,
  },
  skeletonPrices: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
