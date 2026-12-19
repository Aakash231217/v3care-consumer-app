import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ServicePricingView } from '@/components/ServicePricingView';
import {
  CountBubble,
  ErrorState,
  HeaderIconButton,
  ScreenHeader,
} from '@/components/ui';
import { isSafeSlug } from '@/lib/validators';
import { cartTotals, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors } from '@/theme';

/** Pricing for one sub-service, e.g. "Bathroom Cleaning With Machine". */
export default function SubServiceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    slug: string;
    sub: string;
    name?: string;
    subName?: string;
    category?: string;
  }>();

  const city = useSessionStore((state) => state.city);
  const cartItems = useCartStore((state) => state.items);
  const totals = cartTotals(cartItems);

  const slug = typeof params.slug === 'string' ? params.slug : '';
  const subSlug = typeof params.sub === 'string' ? params.sub : '';
  const title = params.subName ?? params.name ?? 'Service';

  const cartButton = (
    <HeaderIconButton
      icon={ShoppingCart}
      label={`Cart, ${totals.count} item${totals.count === 1 ? '' : 's'}`}
      onPress={() => router.push('/cart')}
      badge={<CountBubble count={totals.count} />}
    />
  );

  if (!isSafeSlug(slug) || !isSafeSlug(subSlug)) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title={title} right={cartButton} />
        <ErrorState
          title="Option not found"
          message="This link is no longer valid. Please pick the option again from the list."
          onRetry={() => router.replace('/(tabs)/services')}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={title}
        subtitle={params.name && params.subName ? params.name : (city?.cityName ?? '')}
        right={cartButton}
      />
      <ServicePricingView
        serviceSlug={slug}
        serviceSubSlug={subSlug}
        fallbackTitle={params.name ?? title}
        {...(params.category ? { categoryName: params.category } : {})}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
});
