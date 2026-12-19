import { Minus, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

/**
 * Numeric stepper, used for the sofa seat count.
 *
 * Both buttons stay visible at the limits and go disabled instead of
 * disappearing, so the control does not change width as the value changes.
 */
export function Stepper({
  value,
  min = 1,
  max = 20,
  onChange,
  suffix,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  suffix?: string;
}) {
  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View style={styles.container}>
      <StepButton
        icon={Minus}
        label="Decrease"
        disabled={!canDecrease}
        onPress={() => onChange(Math.max(min, value - 1))}
      />
      <View style={styles.valueBox}>
        <Text variant="h3">{value}</Text>
        {suffix ? (
          <Text variant="caption" tone="secondary">
            {suffix}
          </Text>
        ) : null}
      </View>
      <StepButton
        icon={Plus}
        label="Increase"
        disabled={!canIncrease}
        onPress={() => onChange(Math.min(max, value + 1))}
      />
    </View>
  );
}

function StepButton({
  icon: Icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof Plus;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      activeScale={0.9}
      haptic
      style={[styles.button, disabled ? styles.buttonDisabled : null].filter(Boolean) as never}
    >
      <Icon size={18} color={disabled ? colors.textDisabled : colors.primary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 4,
  },
  button: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.primaryBorder,
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  buttonDisabled: {
    backgroundColor: colors.borderSoft,
    borderColor: colors.border,
  },
  valueBox: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    justifyContent: 'center',
    minWidth: 86,
  },
});
