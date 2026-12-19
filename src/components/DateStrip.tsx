import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { PressableScale, Text } from '@/components/ui';
import type { DateOption } from '@/lib/dates';
import { colors, radius, spacing } from '@/theme';

const ITEM_WIDTH = 68;
const ITEM_GAP = spacing.sm;

/**
 * Horizontal date picker for the service date.
 *
 * A strip beats a calendar modal here: the booking window is three weeks and
 * every tap re-prices the cart, so the choice needs to stay visible next to the
 * total rather than hide behind a dialog.
 */
export function DateStrip({
  options,
  selected,
  onSelect,
}: {
  options: DateOption[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  const listRef = useRef<FlatList<DateOption>>(null);
  const selectedIndex = options.findIndex((option) => option.value === selected);

  useEffect(() => {
    // Keep the chosen date on screen when returning to this step.
    if (selectedIndex > 1) {
      listRef.current?.scrollToOffset({
        offset: Math.max(0, (selectedIndex - 1) * (ITEM_WIDTH + ITEM_GAP)),
        animated: false,
      });
    }
  }, [selectedIndex]);

  return (
    <FlatList
      ref={listRef}
      data={options}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item) => item.value}
      contentContainerStyle={styles.list}
      getItemLayout={(_, index) => ({
        length: ITEM_WIDTH + ITEM_GAP,
        offset: (ITEM_WIDTH + ITEM_GAP) * index,
        index,
      })}
      renderItem={({ item }) => {
        const isSelected = item.value === selected;
        return (
          <PressableScale
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${item.dayLabel} ${item.dateLabel} ${item.monthLabel}`}
            onPress={() => onSelect(item.value)}
            activeScale={0.94}
            style={[
              styles.item,
              {
                borderColor: isSelected ? colors.primary : colors.border,
                backgroundColor: isSelected ? colors.primary : colors.surface,
              },
            ]}
          >
            <Text
              variant="overline"
              numberOfLines={1}
              style={{ color: isSelected ? colors.textInverse : colors.textMuted }}
            >
              {item.dayLabel.slice(0, 3).toUpperCase()}
            </Text>
            <Text
              variant="h3"
              style={{ color: isSelected ? colors.textInverse : colors.text }}
            >
              {item.dateLabel}
            </Text>
            <Text
              variant="caption"
              style={{ color: isSelected ? colors.textInverse : colors.textSecondary }}
            >
              {item.monthLabel}
            </Text>
            {item.isWeekend ? (
              <View
                style={[
                  styles.weekendDot,
                  { backgroundColor: isSelected ? colors.textInverse : colors.warning },
                ]}
              />
            ) : (
              <View style={styles.weekendSpacer} />
            )}
          </PressableScale>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    gap: ITEM_GAP,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xs,
  },
  item: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: 1,
    paddingVertical: spacing.sm,
    width: ITEM_WIDTH,
  },
  weekendDot: {
    borderRadius: radius.pill,
    height: 4,
    marginTop: 3,
    width: 4,
  },
  weekendSpacer: {
    height: 7,
  },
});
