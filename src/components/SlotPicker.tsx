import { Clock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { PressableScale, Skeleton, Text } from '@/components/ui';
import { isSlotBookable } from '@/lib/dates';
import { colors, radius, spacing } from '@/theme';

/**
 * Arrival-window picker.
 *
 * Slots that have already started (or start within the hour) on the selected
 * date are shown disabled rather than hidden, so a customer can see the full
 * day and understand why the early slots are unavailable.
 */
export function SlotPicker({
  slots,
  selected,
  serviceDate,
  loading,
  onSelect,
}: {
  slots: string[];
  selected: string;
  serviceDate: string;
  loading?: boolean;
  onSelect: (slot: string) => void;
}) {
  if (loading) {
    return (
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} width="47%" height={52} borderRadius={radius.md} />
        ))}
      </View>
    );
  }

  if (slots.length === 0) {
    return (
      <Text variant="caption" tone="secondary">
        Slot timings are being updated. Pick a date and our team will confirm the time with you.
      </Text>
    );
  }

  return (
    <View style={styles.grid}>
      {slots.map((slot) => {
        const isSelected = slot === selected;
        const available = isSlotBookable(slot, serviceDate);

        return (
          <PressableScale
            key={slot}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected, disabled: !available }}
            accessibilityLabel={available ? slot : `${slot}, not available today`}
            disabled={!available}
            onPress={() => onSelect(slot)}
            activeScale={0.97}
            style={[
              styles.slot,
              {
                borderColor: !available
                  ? colors.border
                  : isSelected
                    ? colors.primary
                    : colors.border,
                backgroundColor: !available
                  ? colors.borderSoft
                  : isSelected
                    ? colors.primarySoft
                    : colors.surface,
              },
            ]}
          >
            <Clock
              size={15}
              color={
                !available ? colors.textDisabled : isSelected ? colors.primary : colors.textMuted
              }
            />
            <Text
              variant="captionSemi"
              numberOfLines={1}
              style={{
                color: !available
                  ? colors.textDisabled
                  : isSelected
                    ? colors.primary
                    : colors.text,
              }}
            >
              {slot}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  slot: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexBasis: '47%',
    flexDirection: 'row',
    flexGrow: 1,
    gap: spacing.sm,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: spacing.sm,
  },
});
