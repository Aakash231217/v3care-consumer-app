import { LocateFixed, MapPin, Search } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import {
  Button,
  Input,
  PressableScale,
  Sheet,
  Skeleton,
  Text,
  useToast,
} from '@/components/ui';
import { hasMapsKey } from '@/lib/env';
import {
  fetchPlaceDetails,
  fetchPlaceSuggestions,
  locationFailureMessage,
  resolveCurrentLocation,
  type PlaceSuggestion,
  type ResolvedAddress,
} from '@/lib/geo';
import { colors, radius, spacing } from '@/theme';

const DEBOUNCE_MS = 300;

/**
 * Address search.
 *
 * Two ways in — type to search, or use the device location — because either can
 * fail: location permission may be denied, and the Places lookup needs network.
 * When both are unavailable the customer can still continue and type the address
 * into the form fields, so this sheet is never a hard gate.
 */
export function AddressSearchSheet({
  visible,
  onClose,
  onResolved,
}: {
  visible: boolean;
  onClose: () => void;
  onResolved: (address: ResolvedAddress) => void;
}) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Reset between openings, so the previous search is not shown for a new address.
  useEffect(() => {
    if (!visible) {
      setQuery('');
      setSuggestions([]);
      setSearching(false);
      setResolvingId(null);
    }
  }, [visible]);

  useEffect(() => {
    const trimmed = query.trim();

    abortRef.current?.abort();

    if (trimmed.length < 3 || !hasMapsKey) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);

    const timer = setTimeout(async () => {
      const results = await fetchPlaceSuggestions(trimmed, controller.signal);
      if (controller.signal.aborted) return;
      setSuggestions(results);
      setSearching(false);
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const handlePick = async (suggestion: PlaceSuggestion) => {
    setResolvingId(suggestion.placeId);
    const details = await fetchPlaceDetails(suggestion.placeId);
    setResolvingId(null);

    if (!details) {
      toast.error('Could not load that address. Please try another one.');
      return;
    }

    onResolved({
      ...details,
      // Places sometimes returns an empty formatted address for a locality.
      formattedAddress: details.formattedAddress || suggestion.description,
    });
    onClose();
  };

  const handleUseLocation = async () => {
    setLocating(true);
    const result = await resolveCurrentLocation();
    setLocating(false);

    if (!result.ok) {
      toast.error(locationFailureMessage(result.reason));
      return;
    }

    onResolved(result.address);
    toast.success('Location added.');
    onClose();
  };

  const showEmptyHint = query.trim().length < 3;
  const noResults = !searching && !showEmptyHint && suggestions.length === 0;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Where do you need the service?"
      subtitle="Search your area, or use your current location"
      maxHeightRatio={0.9}
    >
      <View style={styles.searchWrap}>
        <Input
          icon={Search}
          placeholder="Search area, street or landmark"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          autoFocus={hasMapsKey}
          editable={hasMapsKey}
          {...(hasMapsKey
            ? {}
            : { hint: 'Search is unavailable right now. Use your location, or type the address on the previous screen.' })}
        />

        <Button
          label={locating ? 'Getting your location' : 'Use my current location'}
          icon={LocateFixed}
          variant="secondary"
          loading={locating}
          onPress={handleUseLocation}
          fullWidth
          style={styles.locationButton}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {searching ? (
          <View style={styles.loadingList}>
            {[0, 1, 2].map((key) => (
              <View key={key} style={styles.loadingRow}>
                <Skeleton width={20} height={20} borderRadius={radius.pill} />
                <View style={styles.loadingText}>
                  <Skeleton width="65%" height={14} />
                  <Skeleton width="40%" height={11} />
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {!searching && showEmptyHint && hasMapsKey ? (
          <Text variant="caption" tone="muted" style={styles.hint}>
            Type at least 3 letters to see suggestions.
          </Text>
        ) : null}

        {noResults ? (
          <Text variant="caption" tone="muted" style={styles.hint}>
            No matches for that search. Try a nearby landmark or your society name.
          </Text>
        ) : null}

        {suggestions.map((suggestion) => (
          <PressableScale
            key={suggestion.placeId}
            accessibilityRole="button"
            accessibilityLabel={suggestion.description}
            onPress={() => handlePick(suggestion)}
            activeScale={0.985}
            style={styles.row}
          >
            <MapPin size={18} color={colors.primary} />
            <View style={styles.rowText}>
              <Text variant="bodyMedium" numberOfLines={1}>
                {suggestion.primaryText}
              </Text>
              {suggestion.secondaryText ? (
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {suggestion.secondaryText}
                </Text>
              ) : null}
            </View>
            {resolvingId === suggestion.placeId ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : null}
          </PressableScale>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    gap: spacing.md,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
  },
  locationButton: {
    marginBottom: spacing.xs,
  },
  list: {
    paddingBottom: spacing.base,
    paddingHorizontal: spacing.base,
  },
  row: {
    alignItems: 'center',
    borderBottomColor: colors.borderSoft,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  hint: {
    paddingVertical: spacing.base,
  },
  loadingList: {
    gap: spacing.base,
    paddingTop: spacing.md,
  },
  loadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  loadingText: {
    flex: 1,
    gap: spacing.sm,
  },
});
