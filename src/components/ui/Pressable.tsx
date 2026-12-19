import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform, Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: ViewStyle | ViewStyle[];
  /** How far the element shrinks while held. 1 disables the effect. */
  activeScale?: number;
  /** Dim the element while held, for large tappable cards. */
  dimOnPress?: boolean;
  /** Light haptic tick on press-in. Reserve for meaningful actions. */
  haptic?: boolean;
};

/**
 * A Pressable that shrinks slightly while held.
 *
 * Android's ripple stops at the view bounds and does nothing for cards with
 * rounded corners, so the scale is applied on both platforms to make every
 * tappable surface acknowledge the touch the same way.
 */
export function PressableScale({
  style,
  activeScale = 0.97,
  dimOnPress = false,
  haptic = false,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = useCallback<NonNullable<PressableProps['onPressIn']>>(
    (event) => {
      if (!disabled) {
        scale.value = withSpring(activeScale, { damping: 18, stiffness: 320 });
        if (dimOnPress) opacity.value = withTiming(0.9, { duration: 90 });
        if (haptic && Platform.OS !== 'web') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }
      onPressIn?.(event);
    },
    [activeScale, dimOnPress, disabled, haptic, onPressIn, opacity, scale],
  );

  const handlePressOut = useCallback<NonNullable<PressableProps['onPressOut']>>(
    (event) => {
      scale.value = withSpring(1, { damping: 18, stiffness: 320 });
      if (dimOnPress) opacity.value = withTiming(1, { duration: 120 });
      onPressOut?.(event);
    },
    [dimOnPress, onPressOut, opacity, scale],
  );

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, animatedStyle]}
    />
  );
}
