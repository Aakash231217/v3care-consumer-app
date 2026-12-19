import { Check, CircleSlash } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { TIMELINE_STEPS, type StatusMeta } from '@/lib/bookingStatus';
import { colors, radius, spacing } from '@/theme';

/**
 * Vertical progress track for a booking.
 *
 * A cancelled booking gets its own single-row treatment: showing it against the
 * step track would imply progress that did not happen.
 */
export function BookingTimeline({ status }: { status: StatusMeta }) {
  if (status.step < 0) {
    return (
      <View style={styles.cancelledRow}>
        <View style={styles.cancelledIcon}>
          <CircleSlash size={16} color={colors.danger} />
        </View>
        <View style={styles.cancelledText}>
          <Text variant="bodySemi" tone="danger">
            Booking cancelled
          </Text>
          <Text variant="caption" tone="secondary">
            {status.hint}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View>
      {TIMELINE_STEPS.map((label, index) => {
        const isDone = index <= status.step;
        const isCurrent = index === status.step;
        const isLast = index === TIMELINE_STEPS.length - 1;

        return (
          <View key={label} style={styles.step}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: isDone ? colors.primary : colors.surface,
                    borderColor: isDone ? colors.primary : colors.border,
                  },
                ]}
              >
                {isDone ? <Check size={11} color={colors.textInverse} strokeWidth={3} /> : null}
              </View>
              {!isLast ? (
                <View
                  style={[
                    styles.connector,
                    { backgroundColor: index < status.step ? colors.primary : colors.border },
                  ]}
                />
              ) : null}
            </View>

            <View style={styles.stepBody}>
              <Text variant={isCurrent ? 'bodySemi' : 'body'} tone={isDone ? 'default' : 'muted'}>
                {label}
              </Text>
              {isCurrent ? (
                <Text variant="caption" tone="secondary" style={styles.hint}>
                  {status.hint}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rail: {
    alignItems: 'center',
    width: 20,
  },
  dot: {
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  connector: {
    flex: 1,
    minHeight: 26,
    width: 2,
  },
  stepBody: {
    flex: 1,
    paddingBottom: spacing.base,
  },
  hint: {
    marginTop: 2,
  },
  cancelledRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.md,
  },
  cancelledIcon: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.pill,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  cancelledText: {
    flex: 1,
    gap: 2,
  },
});
