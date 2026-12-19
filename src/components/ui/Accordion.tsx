import { ChevronDown } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, spacing } from '@/theme';

/**
 * Collapsible row, used for FAQs and long service descriptions.
 *
 * Expansion is animated with Reanimated's layout transitions rather than
 * LayoutAnimation, which is a no-op on the new architecture this app runs on.
 */
export function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const rotation = useDerivedValue(() => withTiming(open ? 180 : 0, { duration: 200 }), [open]);
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View layout={LinearTransition.duration(220)} style={styles.container}>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        activeScale={0.995}
        style={styles.header}
      >
        <Text variant="bodySemi" style={styles.title}>
          {title}
        </Text>
        <Animated.View style={chevronStyle}>
          <ChevronDown size={18} color={colors.textSecondary} />
        </Animated.View>
      </PressableScale>

      {open ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(120)}
          style={styles.body}
        >
          {children}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomColor: colors.borderSoft,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.base,
  },
  title: {
    flex: 1,
  },
  body: {
    paddingBottom: spacing.base,
    paddingRight: spacing.xl,
  },
});
