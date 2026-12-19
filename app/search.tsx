import { useRouter } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { friendlyMessage } from '@/api/client';
import { useAllServices, useCategories } from '@/api/queries';
import type { Service } from '@/api/types';
import { ServiceCard } from '@/components/ServiceCard';
import {
  Chip,
  EmptyState,
  ErrorState,
  Input,
  PressableScale,
  ScreenHeader,
  ServiceCardSkeleton,
  SkeletonList,
  Text,
} from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme';

/**
 * Service search.
 *
 * Matching happens on the client because the API has no search endpoint — the
 * full service list is a single cached request, which also makes the results
 * instant as the customer types.
 *
 * Results are limited to categories live in the chosen city, so search cannot
 * lead to a service with no prices.
 */
export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const servicesQuery = useAllServices();
  const city = useSessionStore((state) => state.city);
  const categoriesQuery = useCategories(city?.branchId ?? null);

  const availableSlugs = useMemo(() => {
    const slugs = (categoriesQuery.data ?? [])
      .filter((category) => (category.total ?? 0) > 0)
      .map((category) => category.serviceSuper_url);
    return new Set(slugs);
  }, [categoriesQuery.data]);

  const availableServices = useMemo(() => {
    const all = servicesQuery.data ?? [];
    if (availableSlugs.size === 0) return all;
    return all.filter(
      (service) => !service.serviceSuper_url || availableSlugs.has(service.serviceSuper_url),
    );
  }, [availableSlugs, servicesQuery.data]);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length === 0) return [];

    const terms = trimmed.split(/\s+/);
    return availableServices
      .filter((service) => {
        const haystack = `${service.service} ${service.service_slug}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
      })
      .slice(0, 40);
  }, [availableServices, query]);

  /** Shown before the customer types anything. */
  const suggestions = useMemo(
    () => availableServices.slice(0, 10).map((service) => service.service),
    [availableServices],
  );

  const openService = (service: Service) => {
    router.push({
      pathname: '/service/[slug]',
      params: { slug: service.service_slug, name: service.service },
    });
  };

  const hasQuery = query.trim().length > 0;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Search" {...(city ? { subtitle: city.cityName } : {})} />

      <View style={styles.searchWrap}>
        <Input
          icon={Search}
          placeholder="Try “sofa”, “bathroom”, “painting”"
          value={query}
          onChangeText={setQuery}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          {...(hasQuery
            ? {
                trailing: (
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setQuery('')}
                    activeScale={0.9}
                    style={styles.clearButton}
                  >
                    <X size={14} color={colors.textSecondary} />
                  </PressableScale>
                ),
              }
            : {})}
        />
      </View>

      {servicesQuery.isPending ? (
        <View style={styles.list}>
          <SkeletonList count={4}>{() => <ServiceCardSkeleton />}</SkeletonList>
        </View>
      ) : servicesQuery.isError ? (
        <ErrorState
          title="Search is unavailable"
          message={friendlyMessage(servicesQuery.error)}
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : !hasQuery ? (
        <View style={styles.suggestions}>
          <Text variant="overline" tone="muted">
            Popular searches
          </Text>
          <View style={styles.suggestionChips}>
            {suggestions.map((suggestion) => (
              <Chip key={suggestion} label={suggestion} onPress={() => setQuery(suggestion)} />
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(service) => `${service.id}`}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text variant="caption" tone="secondary">
              {results.length === 0
                ? 'No matches'
                : `${results.length} result${results.length === 1 ? '' : 's'}`}
            </Text>
          }
          ListEmptyComponent={
            <EmptyState
              title="No service matches that"
              message="Try a shorter word, or browse the full catalog by category."
              actionLabel="Browse all services"
              onAction={() => router.replace('/(tabs)/services')}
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
  searchWrap: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    padding: spacing.base,
  },
  list: {
    gap: spacing.md,
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  suggestions: {
    gap: spacing.md,
    padding: spacing.base,
  },
  suggestionChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  clearButton: {
    alignItems: 'center',
    backgroundColor: colors.borderSoft,
    borderRadius: 999,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
});
