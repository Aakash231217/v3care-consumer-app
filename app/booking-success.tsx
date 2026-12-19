import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, CircleCheck, Clock, Copy, PhoneCall } from 'lucide-react-native';
import { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { Button, Card, Divider, Row, Text, useToast } from '@/components/ui';
import { env } from '@/lib/env';
import { formatCurrency, formatDate } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

/**
 * Booking confirmation.
 *
 * Reached with `router.replace`, and the back gesture is disabled in the root
 * layout, so the customer cannot swipe back into the checkout form of a booking
 * that has already been created.
 */
export default function BookingSuccessScreen() {
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{
    ref?: string;
    total?: string;
    date?: string;
    slot?: string;
  }>();

  const bookingRef = params.ref ?? '';
  const total = Number(params.total ?? 0);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, []);

  const copyRef = async () => {
    if (bookingRef.length === 0) return;
    await Clipboard.setStringAsync(bookingRef);
    toast.success('Booking reference copied.');
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(320)} style={styles.hero}>
          <View style={styles.tickRing}>
            <CircleCheck size={38} color={colors.success} strokeWidth={2.2} />
          </View>
          <Text variant="h1" align="center">
            Booking confirmed
          </Text>
          <Text variant="body" tone="secondary" align="center" style={styles.heroBody}>
            We have sent the details on WhatsApp. Our team will call you shortly to confirm the
            visit.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(120).duration(320)}>
          <Card style={styles.card}>
            <Row justify="space-between" align="center">
              <View>
                <Text variant="caption" tone="muted">
                  Booking reference
                </Text>
                <Text variant="h3" selectable>
                  {bookingRef || '—'}
                </Text>
              </View>
              {bookingRef ? (
                <Button
                  label="Copy"
                  icon={Copy}
                  variant="outline"
                  size="sm"
                  onPress={() => void copyRef()}
                />
              ) : null}
            </Row>

            <Divider style={styles.divider} />

            <Row gap={spacing.md} align="center">
              <View style={styles.metaIcon}>
                <CalendarDays size={16} color={colors.primary} />
              </View>
              <View style={styles.metaText}>
                <Text variant="caption" tone="muted">
                  Service date
                </Text>
                <Text variant="bodySemi">{formatDate(params.date)}</Text>
              </View>
            </Row>

            {params.slot ? (
              <Row gap={spacing.md} align="center" style={styles.metaRow}>
                <View style={styles.metaIcon}>
                  <Clock size={16} color={colors.primary} />
                </View>
                <View style={styles.metaText}>
                  <Text variant="caption" tone="muted">
                    Arrival slot
                  </Text>
                  <Text variant="bodySemi">{params.slot}</Text>
                </View>
              </Row>
            ) : null}

            <Divider style={styles.divider} />

            <Row justify="space-between" align="center">
              <View>
                <Text variant="caption" tone="muted">
                  Amount payable
                </Text>
                <Text variant="price">{formatCurrency(total)}</Text>
              </View>
              <View style={styles.payLaterPill}>
                <Text variant="captionSemi" tone="success">
                  Pay after service
                </Text>
              </View>
            </Row>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(320)} style={styles.nextCard}>
          <Text variant="h4">What happens next</Text>
          <View style={styles.nextList}>
            <NextStep index={1} text="Our team calls you to confirm the slot and requirements." />
            <NextStep index={2} text="A verified professional is assigned to your booking." />
            <NextStep index={3} text="They arrive in the chosen window with all equipment." />
            <NextStep index={4} text="You pay once the work is done and you are satisfied." />
          </View>
        </Animated.View>

        <View style={styles.actions}>
          <Button
            label="View my bookings"
            onPress={() => router.replace('/(tabs)/bookings')}
            fullWidth
          />
          <Button
            label="Back to home"
            variant="outline"
            onPress={() => router.replace('/(tabs)')}
            fullWidth
          />
          <Button
            label={`Call us on ${env.supportPhone}`}
            icon={PhoneCall}
            variant="ghost"
            size="sm"
            onPress={() => void Linking.openURL(`tel:+91${env.supportPhone}`)}
            fullWidth
          />
        </View>
      </ScrollView>
    </View>
  );
}

function NextStep({ index, text }: { index: number; text: string }) {
  return (
    <Row gap={spacing.md} align="flex-start">
      <View style={styles.stepBullet}>
        <Text variant="captionSemi" tone="brand">
          {index}
        </Text>
      </View>
      <Text variant="body" tone="secondary" style={styles.stepText}>
        {text}
      </Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    gap: spacing.base,
    padding: spacing.base,
    paddingBottom: spacing.xxl,
    paddingTop: spacing.huge,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  tickRing: {
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    height: 76,
    justifyContent: 'center',
    marginBottom: spacing.sm,
    width: 76,
  },
  heroBody: {
    maxWidth: 320,
  },
  card: {
    gap: spacing.xs,
  },
  divider: {
    marginVertical: spacing.base,
  },
  metaRow: {
    marginTop: spacing.md,
  },
  metaIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  metaText: {
    flex: 1,
    gap: 1,
  },
  payLaterPill: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  nextCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
    padding: spacing.base,
  },
  nextList: {
    gap: spacing.md,
  },
  stepBullet: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  stepText: {
    flex: 1,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
