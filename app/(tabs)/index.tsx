import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChevronDown, Search, ShoppingCart } from 'lucide-react-native';
import { useMemo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { friendlyMessage } from '@/api/client';
import { useAllServices, useCategories, useTestimonials } from '@/api/queries';
import type { Service } from '@/api/types';
import { CategoryTile } from '@/components/CategoryTile';
import { HowItWorks, SupportCard, Testimonials, TrustStrip } from '@/components/HomeSections';
import { ServiceImage } from '@/components/ServiceImage';
import {
  Badge,
  CategoryTileSkeleton,
  CountBubble,
  ErrorState,
  PressableScale,
  Row,
  SectionHeader,
  Text,
} from '@/components/ui';
import { imageUrl } from '@/lib/env';
import { cartTotals, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

const CATEGORY_COLUMNS = 3;
const POPULAR_LIMIT = 8;
const REVIEW_LIMIT = 10;

/**
 * Home.
 *
 * Ordered by what a returning customer needs first: which city they are in,
 * search, then the category grid. Everything below that is supporting content.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const city = useSessionStore((state) => state.city);
  const profile = useSessionStore((state) => state.profile);
  const cartItems = useCartStore((state) => state.items);
  const totals = cartTotals(cartItems);

  const categoriesQuery = useCategories(city?.branchId ?? null);
  const servicesQuery = useAllServices();
  const reviews = (useTestimonials().data ?? []).slice(0, REVIEW_LIMIT);

  const availableCategories = useMemo(
    () => (categoriesQuery.data ?? []).filter((category) => (category.total ?? 0) > 0),
    [categoriesQuery.data],
  );

  /**
   * "Popular" is the catalog's own sort order, narrowed to categories that are
   * live in this city — the all-services endpoint is not branch-scoped, so
   * without this filter the list can offer services the city does not run.
   */
  const popularServices = useMemo<Service[]>(() => {
    const categorySlugs = new Set(availableCategories.map((category) => category.serviceSuper_url));
    if (categorySlugs.size === 0) return [];
    return (servicesQuery.data ?? [])
      .filter((service) => service.serviceSuper_url && categorySlugs.has(service.serviceSuper_url))
      .slice(0, POPULAR_LIMIT);
  }, [availableCategories, servicesQuery.data]);

  const tileWidth = Math.floor(
    (width - spacing.base * 2 - spacing.md * (CATEGORY_COLUMNS - 1)) / CATEGORY_COLUMNS,
  );

  const refreshing = categoriesQuery.isRefetching || servicesQuery.isRefetching;

  const openCategory = (slug: string, name: string) => {
    router.push({ pathname: '/category/[slug]', params: { slug, name } });
  };

  const openService = (service: Service) => {
    router.push({
      pathname: '/service/[slug]',
      params: { slug: service.service_slug, name: service.service },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Row justify="space-between" align="center">
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            contentFit="contain"
            transition={0}
          />

          <Row gap={spacing.sm} align="center">
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`Change city, currently ${city?.cityName ?? 'not set'}`}
              onPress={() => router.push('/city')}
              activeScale={0.95}
              style={styles.cityChip}
            >
              <Text variant="captionSemi" numberOfLines={1} style={styles.cityChipText}>
                {city?.cityName ?? 'Select city'}
              </Text>
              <ChevronDown size={14} color={colors.textSecondary} />
            </PressableScale>

            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`Cart, ${totals.count} item${totals.count === 1 ? '' : 's'}`}
              onPress={() => router.push('/cart')}
              activeScale={0.92}
              style={styles.cartButton}
            >
              <ShoppingCart size={19} color={colors.text} />
              <CountBubble count={totals.count} />
            </PressableScale>
          </Row>
        </Row>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Search services"
          onPress={() => router.push('/search')}
          activeScale={0.99}
          style={styles.searchBar}
        >
          <Search size={18} color={colors.textMuted} />
          <Text variant="body" tone="muted">
            Search cleaning, painting, pest control…
          </Text>
        </PressableScale>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void categoriesQuery.refetch();
              void servicesQuery.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.greeting}>
          <Text variant="hero">
            {profile?.name ? `Hi ${firstName(profile.name)},` : 'Home services,'}
          </Text>
          <Text variant="hero" tone="brand">
            done properly.
          </Text>
          <Text variant="body" tone="secondary" style={styles.greetingBody}>
            Verified professionals, upfront prices, and slots that fit your day.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="What do you need?"
            subtitle={city ? `Available in ${city.cityName}` : undefined}
          />

          {categoriesQuery.isPending ? (
            <View style={styles.categoryGrid}>
              {[0, 1, 2, 3, 4, 5].map((key) => (
                <CategoryTileSkeleton key={key} />
              ))}
            </View>
          ) : categoriesQuery.isError ? (
            <ErrorState
              title="Could not load services"
              message={friendlyMessage(categoriesQuery.error)}
              onRetry={() => void categoriesQuery.refetch()}
            />
          ) : availableCategories.length === 0 ? (
            <ErrorState
              title={`Nothing live in ${city?.cityName ?? 'this city'} yet`}
              message="We are onboarding professionals here. Try another city, or call us and we will arrange a visit."
              onRetry={() => router.push('/city')}
            />
          ) : (
            <View style={styles.categoryGrid}>
              {availableCategories.map((category) => (
                <CategoryTile
                  key={category.id}
                  category={category}
                  width={tileWidth}
                  onPress={() => openCategory(category.serviceSuper_url, category.serviceSuper)}
                />
              ))}
            </View>
          )}
        </View>

        {popularServices.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title="Most booked"
              subtitle="Quick to book, priced upfront"
              action={
                <PressableScale
                  accessibilityRole="button"
                  onPress={() => router.push('/(tabs)/services')}
                  style={styles.linkButton}
                >
                  <Text variant="captionSemi" tone="brand">
                    See all
                  </Text>
                </PressableScale>
              }
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.popularRow}
            >
              {popularServices.map((service) => (
                <PressableScale
                  key={service.id}
                  accessibilityRole="button"
                  accessibilityLabel={service.service}
                  onPress={() => openService(service)}
                  activeScale={0.96}
                  style={styles.popularCard}
                >
                  <ServiceImage
                    uri={imageUrl.service(service.service_image)}
                    height={104}
                    borderRadius={0}
                  />
                  <View style={styles.popularBody}>
                    <Text variant="captionSemi" numberOfLines={2}>
                      {service.service}
                    </Text>
                    <Text variant="caption" tone="brand">
                      View prices
                    </Text>
                  </View>
                </PressableScale>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="Why V3 Care" />
          <TrustStrip />
        </View>

        {reviews.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="What customers say" subtitle="In their own words" />
            <Testimonials items={reviews} />
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="How it works" subtitle="Four steps, no paperwork" />
          <HowItWorks />
        </View>

        <View style={styles.section}>
          <SupportCard />
        </View>

        <View style={styles.footerNote}>
          <Badge label="Serving 20+ Indian cities" tone="brand" />
          <Text variant="caption" tone="muted" align="center">
            V3 Care · Professional home and corporate services
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function firstName(fullName: string): string {
  const [first] = fullName.trim().split(/\s+/);
  return first ?? fullName;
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
    paddingHorizontal: spacing.base,
  },
  logo: {
    height: 30,
    width: 92,
  },
  cityChip: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.xs,
    maxWidth: 150,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  cityChipText: {
    flexShrink: 1,
  },
  cartButton: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  searchBar: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
  },
  content: {
    paddingTop: spacing.lg,
  },
  greeting: {
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.base,
  },
  greetingBody: {
    marginTop: spacing.sm,
    maxWidth: 300,
  },
  section: {
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.base,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  linkButton: {
    paddingBottom: 2,
  },
  popularRow: {
    gap: spacing.md,
    paddingRight: spacing.base,
  },
  popularCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    width: 150,
  },
  popularBody: {
    gap: 2,
    padding: spacing.md,
  },
  footerNote: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.base,
  },
});
