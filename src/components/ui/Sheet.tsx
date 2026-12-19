import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

/**
 * Bottom sheet.
 *
 * Built on RN's Modal rather than a gesture-driven sheet library: every sheet in
 * this app is a short list or a form, both of which need reliable keyboard
 * avoidance more than they need a drag handle. Tapping the backdrop or the close
 * button dismisses, and Android's back button is handled by Modal itself.
 */
export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  /** Caps the body height as a fraction of the screen; the body then scrolls. */
  maxHeightRatio = 0.85,
  contentStyle,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxHeightRatio?: number;
  contentStyle?: ViewStyle;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <AnimatedBackdrop onPress={onClose} />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}
          pointerEvents="box-none"
        >
          <Animated.View
            entering={SlideInDown.duration(260)}
            exiting={SlideOutDown.duration(200)}
            style={[
              styles.sheet,
              {
                maxHeight: `${Math.round(maxHeightRatio * 100)}%`,
                paddingBottom: Math.max(insets.bottom, spacing.base),
              },
            ]}
          >
            <View style={styles.grabber} />

            {title ? (
              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text variant="h3" numberOfLines={1}>
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text variant="caption" tone="secondary" numberOfLines={2}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={onClose}
                  activeScale={0.9}
                  style={styles.closeButton}
                >
                  <X size={18} color={colors.text} />
                </PressableScale>
              </View>
            ) : null}

            <View style={[styles.body, contentStyle]}>{children}</View>

            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function AnimatedBackdrop({ onPress }: { onPress: () => void }) {
  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(160)}
      style={styles.backdrop}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: colors.overlay,
    ...StyleSheet.absoluteFill,
  },
  keyboardView: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
  },
  grabber: {
    alignSelf: 'center',
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    height: 4,
    marginBottom: spacing.sm,
    width: 40,
  },
  header: {
    alignItems: 'flex-start',
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.base,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderRadius: radius.pill,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  body: {
    flexShrink: 1,
  },
  footer: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
  },
});
