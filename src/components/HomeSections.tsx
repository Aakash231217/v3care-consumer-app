import * as Linking from 'expo-linking';
import {
  BadgeCheck,
  CalendarCheck,
  ClipboardList,
  Leaf,
  MessageCircle,
  PhoneCall,
  Quote,
  ReceiptIndianRupee,
  Sparkles,
  Wrench,
} from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Testimonial } from '@/api/types';
import { Button, Card, PressableScale, Row, Text } from '@/components/ui';
import { env } from '@/lib/env';
import { titleCase } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

/**
 * Static home-screen content.
 *
 * The claims here are the ones V3 Care publishes on its own site — verified
 * professionals, eco-friendly supplies, transparent pricing. Nothing is
 * invented: the reviews are the ones the office has published, shown as
 * written, with no star rating because the records do not carry one.
 */

const PROMISES = [
  {
    icon: BadgeCheck,
    title: 'Verified professionals',
    body: 'Trained, background-checked staff for every job.',
  },
  {
    icon: ReceiptIndianRupee,
    title: 'Transparent pricing',
    body: 'Rates are shown upfront, before you book.',
  },
  {
    icon: Leaf,
    title: 'Child & pet safe',
    body: 'Eco-friendly supplies, safe around your family.',
  },
  {
    icon: Wrench,
    title: 'Professional equipment',
    body: 'Industry-grade machines and cleaning agents.',
  },
] as const;

export function TrustStrip() {
  return (
    <View style={styles.promiseGrid}>
      {PROMISES.map((promise) => (
        <View key={promise.title} style={styles.promiseCard}>
          <View style={styles.promiseIcon}>
            <promise.icon size={17} color={colors.primary} />
          </View>
          <Text variant="captionSemi" numberOfLines={1}>
            {promise.title}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {promise.body}
          </Text>
        </View>
      ))}
    </View>
  );
}

const STEPS = [
  { icon: ClipboardList, title: 'Pick a service', body: 'Choose the service and the package that fits.' },
  { icon: CalendarCheck, title: 'Choose date & slot', body: 'Same-day and weekend slots available.' },
  { icon: Sparkles, title: 'We arrive and clean', body: 'A verified professional does the job.' },
  { icon: ReceiptIndianRupee, title: 'Pay after service', body: 'Settle the bill once you are happy.' },
] as const;

export function HowItWorks() {
  return (
    <Card>
      {STEPS.map((step, index) => (
        <Row key={step.title} gap={spacing.md} align="flex-start" style={styles.stepRow}>
          <View style={styles.stepRail}>
            <View style={styles.stepIcon}>
              <step.icon size={16} color={colors.primary} />
            </View>
            {index < STEPS.length - 1 ? <View style={styles.stepConnector} /> : null}
          </View>
          <View style={styles.stepBody}>
            <Text variant="bodySemi">{step.title}</Text>
            <Text variant="caption" tone="secondary">
              {step.body}
            </Text>
          </View>
        </Row>
      ))}
    </Card>
  );
}

/** Published customer reviews, as a horizontal rail. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.reviewRail}
    >
      {items.map((item, index) => {
        const name = titleCase(item.testimonial_user) || 'V3 Care customer';
        return (
          <View key={`${name}-${index}`} style={styles.reviewCard}>
            <Quote size={18} color={colors.primary} />
            <Text variant="body" tone="secondary" numberOfLines={8} style={styles.reviewBody}>
              {(item.testimonial_description ?? '').trim()}
            </Text>
            <Row gap={spacing.sm} align="center">
              <View style={styles.reviewAvatar}>
                <Text variant="captionSemi" tone="brand">
                  {name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text variant="captionSemi" numberOfLines={1} style={styles.reviewName}>
                {name}
              </Text>
            </Row>
          </View>
        );
      })}
    </ScrollView>
  );
}

/** Call / WhatsApp shortcuts. Some customers will always prefer to talk. */
export function SupportCard() {
  const openDialer = () => {
    void Linking.openURL(`tel:+91${env.supportPhone}`);
  };

  const openWhatsApp = () => {
    void Linking.openURL(
      `https://wa.me/91${env.supportWhatsapp}?text=${encodeURIComponent(
        'Hi V3 Care, I need help with a booking.',
      )}`,
    );
  };

  return (
    <Card style={styles.supportCard}>
      <Row gap={spacing.md} align="center">
        <View style={styles.supportIcon}>
          <PhoneCall size={18} color={colors.primary} />
        </View>
        <View style={styles.supportText}>
          <Text variant="h4">Need help choosing?</Text>
          <Text variant="caption" tone="secondary">
            Talk to our team about pricing, slots or a custom requirement.
          </Text>
        </View>
      </Row>

      <Row gap={spacing.sm} style={styles.supportActions}>
        <Button
          label="Call us"
          icon={PhoneCall}
          variant="outline"
          size="sm"
          onPress={openDialer}
          style={styles.supportButton}
        />
        <Button
          label="WhatsApp"
          icon={MessageCircle}
          variant="secondary"
          size="sm"
          onPress={openWhatsApp}
          style={styles.supportButton}
        />
      </Row>
    </Card>
  );
}

/** Compact banner used on the Bookings and Account tabs. */
export function SupportRow() {
  const openDialer = () => {
    void Linking.openURL(`tel:+91${env.supportPhone}`);
  };

  return (
    <PressableScale accessibilityRole="button" onPress={openDialer} style={styles.supportRow}>
      <View style={styles.supportIcon}>
        <PhoneCall size={16} color={colors.primary} />
      </View>
      <View style={styles.supportText}>
        <Text variant="bodySemi">Call V3 Care</Text>
        <Text variant="caption" tone="secondary">
          {`+91 ${env.supportPhone}`} · 9 am to 8 pm
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  promiseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  promiseCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexBasis: '47%',
    flexGrow: 1,
    gap: 3,
    padding: spacing.md,
  },
  promiseIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 32,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    width: 32,
  },
  stepRow: {
    minHeight: 56,
  },
  stepRail: {
    alignItems: 'center',
    width: 32,
  },
  stepIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  stepConnector: {
    backgroundColor: colors.border,
    flex: 1,
    marginVertical: 2,
    width: 2,
  },
  stepBody: {
    flex: 1,
    gap: 1,
    paddingBottom: spacing.base,
  },
  reviewRail: {
    gap: spacing.md,
    paddingRight: spacing.base,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
    padding: spacing.base,
    width: 272,
  },
  reviewBody: {
    flexGrow: 1,
  },
  reviewAvatar: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  reviewName: {
    flex: 1,
  },
  supportCard: {
    gap: spacing.base,
  },
  supportIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  supportText: {
    flex: 1,
    gap: 1,
  },
  supportActions: {
    alignSelf: 'stretch',
  },
  supportButton: {
    flex: 1,
  },
  supportRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.base,
  },
});
