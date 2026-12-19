import { useRouter } from 'expo-router';
import { Check, LocateFixed, MapPin, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBranches } from '@/api/queries';
import { friendlyMessage } from '@/api/client';
import type { Branch } from '@/api/types';
import {
  Button,
  ErrorState,
  Input,
  PressableScale,
  ScreenHeader,
  Skeleton,
  Text,
  useToast,
} from '@/components/ui';
import { detectCityName } from '@/lib/geo';
import { useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

/**
 * City picker.
 *
 * Everything downstream is branch-scoped — which services exist, and what they
 * cost — so this is the first thing the app asks for and the one setting that
 * can invalidate the cart.
 */
export default function CityScreen() {
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const { data: branches, isPending, isError, error, refetch } = useBranches();
  const city = useSessionStore((state) => state.city);
  const setCity = useSessionStore((state) => state.setCity);
  const resetCartForBranch = useCartStore((state) => state.resetForBranch);

  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);

  const isFirstRun = city == null;

  const filtered = useMemo(() => {
    const list = branches ?? [];
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length === 0) return list;
    return list.filter((branch) => branch.branch_name.toLowerCase().includes(trimmed));
  }, [branches, query]);

  const commit = (branch: Branch) => {
    setCity({ branchId: branch.id, cityName: branch.branch_name });

    const cartWasCleared = resetCartForBranch(branch.id);
    if (cartWasCleared) {
      toast.info('Your cart was cleared because prices differ by city.');
    }

    if (isFirstRun) {
      router.replace('/(tabs)');
    } else {
      router.back();
    }
  };

  const handleDetect = async () => {
    setDetecting(true);
    const detected = await detectCityName();
    setDetecting(false);

    if (!detected) {
      toast.error('We could not detect your city. Please pick it from the list.');
      return;
    }

    const match = matchBranch(detected, branches ?? []);
    if (!match) {
      toast.info(`We are not in ${detected} yet. Pick the nearest city we serve.`);
      setQuery('');
      return;
    }

    toast.success(`Detected ${match.branch_name}.`);
    commit(match);
  };

  return (
    <View style={styles.screen}>
      {isFirstRun ? (
        <View style={[styles.introHeader, { paddingTop: insets.top + spacing.xl }]}>
          <View style={styles.introIcon}>
            <MapPin size={22} color={colors.primary} />
          </View>
          <Text variant="h1">Where do you need us?</Text>
          <Text variant="body" tone="secondary">
            Services and prices are set per city, so pick yours to get started.
          </Text>
        </View>
      ) : (
        <ScreenHeader title="Change city" subtitle={`Currently ${city?.cityName}`} />
      )}

      <View style={styles.controls}>
        <Input
          icon={Search}
          placeholder="Search for your city"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
        />
        <Button
          label={detecting ? 'Detecting' : 'Use my current location'}
          icon={LocateFixed}
          variant="secondary"
          loading={detecting}
          onPress={handleDetect}
          fullWidth
        />
      </View>

      {isPending ? (
        <View style={styles.list}>
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <Skeleton key={key} height={54} borderRadius={radius.md} />
          ))}
        </View>
      ) : isError ? (
        <ErrorState
          title="Could not load cities"
          message={friendlyMessage(error)}
          onRetry={() => void refetch()}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(branch) => `${branch.id}`}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: Math.max(insets.bottom, spacing.base) + spacing.base },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text variant="overline" tone="muted" style={styles.listHeading}>
              {query.trim().length > 0 ? 'Matching cities' : 'Cities we serve'}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text variant="bodyMedium" align="center">
                No city matches “{query.trim()}”
              </Text>
              <Text variant="caption" tone="secondary" align="center">
                We are expanding quickly. Try a nearby metro, or clear the search to see every city.
              </Text>
              <Button label="Clear search" variant="ghost" size="sm" onPress={() => setQuery('')} />
            </View>
          }
          renderItem={({ item }) => {
            const isSelected = city?.branchId === item.id;
            return (
              <PressableScale
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => commit(item)}
                activeScale={0.985}
                style={[
                  styles.cityRow,
                  isSelected ? { borderColor: colors.primary, backgroundColor: colors.primarySoft } : null,
                ].filter(Boolean) as never}
              >
                <MapPin size={18} color={isSelected ? colors.primary : colors.textMuted} />
                <Text variant="bodyMedium" style={styles.cityName} numberOfLines={1}>
                  {item.branch_name}
                </Text>
                {isSelected ? <Check size={18} color={colors.primary} /> : null}
              </PressableScale>
            );
          }}
        />
      )}
    </View>
  );
}

/**
 * Reverse geocoding returns the local name, which does not always match the
 * branch name in the CRM ("Bangalore" vs "Bengaluru"), so known aliases are
 * checked as well as a plain substring match.
 */
const CITY_ALIAS_GROUPS: string[][] = [
  ['bengaluru', 'bangalore'],
  ['gurugram', 'gurgaon'],
  ['mumbai', 'bombay'],
  ['kolkata', 'calcutta'],
  ['chennai', 'madras'],
  ['ghaziabad', 'gaziyabad'],
  ['bhubaneswar', 'bhubaneshwar'],
];

/**
 * Every spelling a name is known by. Grouped rather than keyed on one spelling,
 * because either side can use either form: the branch list says "Gurgaon" while
 * the geocoder answers "Gurugram", and a lookup keyed on one of them misses.
 */
function spellingsOf(name: string): string[] {
  const group = CITY_ALIAS_GROUPS.find((aliases) => aliases.includes(name));
  return group ?? [name];
}

function matchBranch(detectedCity: string, branches: Branch[]): Branch | null {
  const detected = detectedCity.trim().toLowerCase();
  if (detected.length === 0 || branches.length === 0) return null;

  const named = branches.map((branch) => ({
    branch,
    name: branch.branch_name.trim().toLowerCase(),
  }));

  const exact = named.find((entry) => spellingsOf(entry.name).includes(detected));
  if (exact) return exact.branch;

  // Longest name first, so "Greater Noida" and "Navi Mumbai" are tried before
  // the shorter "Noida" and "Mumbai" they contain.
  const byLength = [...named].sort((a, b) => b.name.length - a.name.length);
  const partial = byLength.find((entry) =>
    spellingsOf(entry.name).some(
      (spelling) => detected.includes(spelling) || spelling.includes(detected),
    ),
  );
  return partial?.branch ?? null;
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  introHeader: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.base,
  },
  introIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 46,
    justifyContent: 'center',
    marginBottom: spacing.sm,
    width: 46,
  },
  controls: {
    gap: spacing.md,
    paddingBottom: spacing.base,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
  },
  list: {
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  listHeading: {
    marginBottom: spacing.xs,
  },
  cityRow: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 54,
    paddingHorizontal: spacing.base,
  },
  cityName: {
    flex: 1,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xxl,
  },
});
