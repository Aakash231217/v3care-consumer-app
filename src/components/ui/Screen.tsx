import { useRouter } from 'expo-router';
import { ArrowLeft, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, radius, shadow, spacing } from '@/theme';

/**
 * Screen chrome: a header that respects the notch and a footer that respects the
 * home indicator. Screens render their own scroll view between the two.
 */

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  showBack = true,
  right,
  /** Removes the bottom hairline, for screens whose content starts with a card. */
  borderless = false,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  right?: ReactNode;
  borderless?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + spacing.sm },
        borderless ? styles.headerBorderless : null,
      ]}
    >
      {showBack ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={handleBack}
          activeScale={0.92}
          style={styles.backButton}
        >
          <ArrowLeft size={20} color={colors.text} />
        </PressableScale>
      ) : null}

      <View style={styles.headerText}>
        <Text variant="h3" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right}
    </View>
  );
}

/** Round icon button for headers. */
export function HeaderIconButton({
  icon: Icon,
  label,
  onPress,
  badge,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  badge?: ReactNode;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      activeScale={0.92}
      style={styles.iconButton}
    >
      <Icon size={20} color={colors.text} />
      {badge}
    </PressableScale>
  );
}

/**
 * Bar pinned to the bottom of the screen for the primary action. Padding for the
 * home indicator is added here so screens do not each guess at it.
 */
export function StickyFooter({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.footer,
        { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.xs },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Extra scroll padding so a sticky footer never covers the last row. */
export function useFooterSpacing(footerHeight = 96): number {
  const insets = useSafeAreaInsets();
  return footerHeight + Math.max(insets.bottom, spacing.md);
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.base,
  },
  headerBorderless: {
    borderBottomWidth: 0,
  },
  headerText: {
    flex: 1,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  footer: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    bottom: 0,
    left: 0,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    position: 'absolute',
    right: 0,
    // Android draws elevation from the view bounds, so a negative offset alone
    // would not lift the bar above the content behind it.
    ...(Platform.OS === 'ios' ? shadow.bar : { elevation: 16 }),
  },
});
