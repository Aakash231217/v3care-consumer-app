import { useRouter } from 'expo-router';
import { Search, ShoppingCart } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { friendlyMessage } from '@/api/client';
import { useCategories, useCategoryServices } from '@/api/queries';
import type { Service } from '@/api/types';
import { ServiceCard } from '@/components/ServiceCard';
import {
  Chip,
  CountBubble,
  EmptyState,
  ErrorState,
  PressableScale,
  ServiceCardSkeleton,
  Skeleton,
  SkeletonList,
  Text,
} from '@/components/ui';
import { cartTotals, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

/**
 * Catalog browser.
 *
 * Category rail across the top, services below. The rail keeps the whole catalog
 * one tap away, which matters because most customers arrive knowing the category
 * ("cleaning") rather than the exact service.
 */
export default function ServicesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const city = useSessionStore((state) => state.city);
  const cartItems = useCartStore((state) => state.items);
  const totals = cartTotals(cartItems);

  const categoriesQuery = useCategories(city?.branchId ?? null);
  const categories = useMemo(
    () => (categoriesQuery.data ?? []).filter((category) => (category.total ?? 0) > 0),
    [categoriesQuery.data],
  );

  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  // Select the first category once they load, and re-select when the city change
  // means the previously active category is no longer offered.
  useEffect(() => {
    if (categories.length === 0) return;
    const stillAvailable = categories.some((category) => category.serviceSuper_url === activeSlug);
    if (!stillAvailable) {
      setActiveSlug(categories[0]?.serviceSuper_url ?? null);
    }
  }, [activeSlug, categories]);

  const servicesQuery = useCategoryServices(activeSlug ?? undefined, city?.branchId ?? null);
  const activeCategory = categories.find((category) => category.serviceSuper_url === activeSlug);
  const services = servicesQuery.data?.services ?? [];

  const openService = (service: Service) => {
    router.push({
      pathname: '/service/[slug]',
      params: {
        slug: service.service_slug,
        name: service.service,
        ...(activeCategory ? { category: activeCategory.serviceSuper } : {}),
      },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text variant="h2">All services</Text>
            <Text variant="caption" tone="secondary">
              {city ? `Available in ${city.cityName}` : 'Choose your city to see prices'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Search services"
              onPress={() => router.push('/search')}
              activeScale={0.92}
              style={styles.iconButton}
            >
              <Search size={19} color={colors.text} />
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`Cart, ${totals.count} item${totals.count === 1 ? '' : 's'}`}
              onPress={() => router.push('/cart')}
              activeScale={0.92}
              style={styles.iconButton}
            >
              <ShoppingCart size={19} color={colors.text} />
              <CountBubble count={totals.count} />
            </PressableScale>
          </View>
        </View>

        {categoriesQuery.isPending ? (
          <View style={styles.railSkeleton}>
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} width={104} height={34} borderRadius={radius.pill} />
            ))}
          </View>
        ) : categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rail}
          >
            {categories.map((category) => (
              <Chip
                key={category.id}
                label={category.serviceSuper}
                selected={category.serviceSuper_url === activeSlug}
                onPress={() => setActiveSlug(category.serviceSuper_url)}
              />
            ))}
          </ScrollView>
        ) : null}
      </View>

      {categoriesQuery.isError ? (
        <ErrorState
          title="Could not load the catalog"
          message={friendlyMessage(categoriesQuery.error)}
          onRetry={() => void categoriesQuery.refetch()}
        />
      ) : categoriesQuery.isSuccess && categories.length === 0 ? (
        <EmptyState
          title={`Nothing live in ${city?.cityName ?? 'this city'} yet`}
          message="We are onboarding professionals here. Pick another city to see what we offer today."
          actionLabel="Change city"
          onAction={() => router.push('/city')}
        />
      ) : servicesQuery.isPending || activeSlug == null ? (
        <View style={styles.list}>
          <SkeletonList count={5}>{() => <ServiceCardSkeleton />}</SkeletonList>
        </View>
      ) : servicesQuery.isError ? (
        <ErrorState
          title="Could not load services"
          message={friendlyMessage(servicesQuery.error)}
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : (
        <FlatList
          data={services}
          keyExtractor={(service) => `${service.id}`}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.xxl }]}
          showsVerticalScrollIndicator={false}
          refreshing={servicesQuery.isRefetching}
          onRefresh={() => void servicesQuery.refetch()}
          ListEmptyComponent={
            <EmptyState
              title="No services here yet"
              message="This category has nothing live in your city right now. Try another category above."
            />
          }
          renderItem={({ item }) => (
            <ServiceCard service={item} onPress={() => openService(item)} />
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
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.base,
  },
  headerText: {
    flex: 1,
    gap: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  rail: {
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  railSkeleton: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  list: {
    gap: spacing.md,
    padding: spacing.base,
  },
});
