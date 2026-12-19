import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { FlatList, StyleSheet, View } from 'react-native';

import { friendlyMessage } from '@/api/client';
import { useCategoryServices } from '@/api/queries';
import type { Service } from '@/api/types';
import { ServiceCard } from '@/components/ServiceCard';
import {
  CountBubble,
  EmptyState,
  ErrorState,
  HeaderIconButton,
  ScreenHeader,
  ServiceCardSkeleton,
  SkeletonList,
  Text,
} from '@/components/ui';
import { stripHtml } from '@/lib/format';
import { isSafeSlug } from '@/lib/validators';
import { cartTotals, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme';

/** Services inside one category, filtered to what the chosen city runs. */
export default function CategoryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ slug: string; name?: string }>();

  const city = useSessionStore((state) => state.city);
  const cartItems = useCartStore((state) => state.items);
  const totals = cartTotals(cartItems);

  const slug = typeof params.slug === 'string' ? params.slug : '';
  const query = useCategoryServices(slug, city?.branchId ?? null);

  const categoryName = query.data?.category?.serviceSuper ?? params.name ?? 'Services';
  const categoryBlurb = stripHtml(query.data?.category?.serviceSuper_meta_description ?? '');
  const services = query.data?.services ?? [];

  const openService = (service: Service) => {
    router.push({
      pathname: '/service/[slug]',
      params: {
        slug: service.service_slug,
        name: service.service,
        category: categoryName,
      },
    });
  };

  const subtitle = city
    ? services.length > 0
      ? `${services.length} service${services.length === 1 ? '' : 's'} in ${city.cityName}`
      : city.cityName
    : undefined;

  const header = (
    <ScreenHeader
      title={categoryName}
      {...(subtitle ? { subtitle } : {})}
      right={
        <HeaderIconButton
          icon={ShoppingCart}
          label={`Cart, ${totals.count} item${totals.count === 1 ? '' : 's'}`}
          onPress={() => router.push('/cart')}
          badge={<CountBubble count={totals.count} />}
        />
      }
    />
  );

  if (!isSafeSlug(slug)) {
    return (
      <View style={styles.screen}>
        {header}
        <ErrorState
          title="Category not found"
          message="This link is no longer valid. Please pick a category from the home screen."
          onRetry={() => router.replace('/(tabs)')}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}

      {query.isPending ? (
        <View style={styles.list}>
          <SkeletonList count={5}>{() => <ServiceCardSkeleton />}</SkeletonList>
        </View>
      ) : query.isError ? (
        <ErrorState
          title="Could not load services"
          message={friendlyMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <FlatList
          data={services}
          keyExtractor={(service) => `${service.id}`}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          ListHeaderComponent={
            categoryBlurb.length > 0 ? (
              <Text variant="body" tone="secondary" style={styles.blurb}>
                {categoryBlurb}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              title={`No ${categoryName.toLowerCase()} in ${city?.cityName ?? 'this city'} yet`}
              message="We are adding professionals here. Try another category, or change your city."
              actionLabel="Change city"
              onAction={() => router.push('/city')}
              secondaryActionLabel="Browse all services"
              onSecondaryAction={() => router.replace('/(tabs)/services')}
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
  list: {
    gap: spacing.md,
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  blurb: {
    marginBottom: spacing.xs,
  },
});
