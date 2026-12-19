import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight, ShoppingCart } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { friendlyMessage } from '@/api/client';
import { useSubServices } from '@/api/queries';
import type { ServiceSub } from '@/api/types';
import { ServiceImage } from '@/components/ServiceImage';
import { ServicePricingView } from '@/components/ServicePricingView';
import {
  Card,
  CountBubble,
  ErrorState,
  HeaderIconButton,
  Row,
  ScreenHeader,
  ServiceCardSkeleton,
  SkeletonList,
  Text,
} from '@/components/ui';
import { imageUrl } from '@/lib/env';
import { isSafeSlug } from '@/lib/validators';
import { cartTotals, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

/**
 * Service screen.
 *
 * A service either has sub-services (variants such as "with machine" / "without
 * machine") or goes straight to a price list. Both live here so the customer
 * never lands on an intermediate screen with a single choice on it.
 */
export default function ServiceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    slug: string;
    name?: string;
    category?: string;
  }>();

  const city = useSessionStore((state) => state.city);
  const cartItems = useCartStore((state) => state.items);
  const totals = cartTotals(cartItems);

  const slug = typeof params.slug === 'string' ? params.slug : '';
  const title = params.name ?? 'Service';

  const subServicesQuery = useSubServices(slug, city?.branchId ?? null);

  const cartButton = (
    <HeaderIconButton
      icon={ShoppingCart}
      label={`Cart, ${totals.count} item${totals.count === 1 ? '' : 's'}`}
      onPress={() => router.push('/cart')}
      badge={<CountBubble count={totals.count} />}
    />
  );

  if (!isSafeSlug(slug)) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title={title} />
        <ErrorState
          title="Service not found"
          message="This link is no longer valid. Please pick the service again from the list."
          onRetry={() => router.replace('/(tabs)/services')}
        />
      </View>
    );
  }

  const openSubService = (sub: ServiceSub) => {
    router.push({
      pathname: '/service/[slug]/[sub]',
      params: {
        slug,
        sub: sub.service_sub_slug,
        name: title,
        subName: sub.service_sub,
        ...(params.category ? { category: params.category } : {}),
      },
    });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={title}
        {...(city ? { subtitle: city.cityName } : {})}
        right={cartButton}
      />

      {subServicesQuery.isPending ? (
        <View style={styles.list}>
          <SkeletonList count={4}>{() => <ServiceCardSkeleton />}</SkeletonList>
        </View>
      ) : subServicesQuery.isError ? (
        <ErrorState
          title="Could not load this service"
          message={friendlyMessage(subServicesQuery.error)}
          onRetry={() => void subServicesQuery.refetch()}
        />
      ) : (subServicesQuery.data ?? []).length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          <Text variant="h3" style={styles.listHeading}>
            Choose an option
          </Text>
          <Text variant="caption" tone="secondary" style={styles.listSubheading}>
            Each option has its own packages and pricing.
          </Text>

          {(subServicesQuery.data ?? []).map((sub) => (
            <Card key={sub.id} onPress={() => openSubService(sub)} padded={false}>
              <Row gap={spacing.md} align="center" style={styles.subRow}>
                <ServiceImage
                  uri={imageUrl.serviceSub(sub.service_sub_image)}
                  width={72}
                  height={72}
                  borderRadius={radius.sm}
                />
                <Text variant="h4" style={styles.subName} numberOfLines={2}>
                  {sub.service_sub}
                </Text>
                <ChevronRight size={20} color={colors.textMuted} />
              </Row>
            </Card>
          ))}
        </ScrollView>
      ) : (
        // No sub-services: this service is priced directly.
        <ServicePricingView
          serviceSlug={slug}
          fallbackTitle={title}
          {...(params.category ? { categoryName: params.category } : {})}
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
  list: {
    gap: spacing.md,
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  listHeading: {
    marginBottom: -spacing.sm,
  },
  listSubheading: {
    marginBottom: spacing.xs,
  },
  subRow: {
    padding: spacing.md,
  },
  subName: {
    flex: 1,
  },
});
