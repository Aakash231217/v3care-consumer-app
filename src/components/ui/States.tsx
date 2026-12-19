import { CircleAlert, Inbox, RefreshCw, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme';

/**
 * Empty and error states.
 *
 * Both always offer a next step. A dead end with nothing but "No data" is the
 * fastest way to make an app feel broken.
 */

export function EmptyState({
  icon: Icon = Inbox,
  title,
  message,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  style,
}: {
  icon?: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconRing}>
        <Icon size={26} color={colors.primary} />
      </View>
      <Text variant="h3" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="body" tone="secondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={styles.action} />
      ) : null}
      {secondaryActionLabel && onSecondaryAction ? (
        <Button
          label={secondaryActionLabel}
          variant="ghost"
          size="sm"
          onPress={onSecondaryAction}
        />
      ) : null}
    </View>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  style,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconRing, styles.errorRing]}>
        <CircleAlert size={26} color={colors.danger} />
      </View>
      <Text variant="h3" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="body" tone="secondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {onRetry ? (
        <Button
          label="Try again"
          icon={RefreshCw}
          variant="outline"
          onPress={onRetry}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

/** Inline notice for a non-blocking problem, e.g. prices failed to refresh. */
export function InlineNotice({
  message,
  tone = 'warning',
  icon: Icon = CircleAlert,
}: {
  message: string;
  tone?: 'warning' | 'danger' | 'info';
  icon?: LucideIcon;
}) {
  const palette =
    tone === 'danger'
      ? { bg: colors.dangerSoft, fg: colors.danger }
      : tone === 'info'
        ? { bg: colors.infoSoft, fg: colors.info }
        : { bg: colors.warningSoft, fg: colors.warning };

  return (
    <View style={[styles.notice, { backgroundColor: palette.bg }]}>
      <Icon size={16} color={palette.fg} />
      <Text variant="caption" style={[styles.noticeText, { color: palette.fg }]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  iconRing: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 60,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    width: 60,
  },
  errorRing: {
    backgroundColor: colors.dangerSoft,
  },
  message: {
    maxWidth: 320,
  },
  action: {
    marginTop: spacing.md,
  },
  notice: {
    alignItems: 'flex-start',
    borderRadius: radius.sm,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
  },
  noticeText: {
    flex: 1,
  },
});
