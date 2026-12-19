import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  CircleCheck,
  FileText,
  Globe,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  User,
} from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Badge,
  Button,
  Card,
  Divider,
  Input,
  PressableScale,
  Row,
  SectionHeader,
  Sheet,
  Text,
  useToast,
} from '@/components/ui';
import { env } from '@/lib/env';
import { formatMobile } from '@/lib/format';
import { isValidEmail, isValidName } from '@/lib/validators';
import { cartTotals, useCartStore } from '@/store/cart';
import { useLocalBookingsStore } from '@/store/localBookings';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

const WEBSITE_URL = 'https://v3care.in';

/**
 * Account.
 *
 * There is no server-side customer account, so this screen manages what the
 * device knows: the verified number, contact details used to prefill checkout,
 * saved addresses, and the chosen city.
 */
export default function AccountScreen() {
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const city = useSessionStore((state) => state.city);
  const profile = useSessionStore((state) => state.profile);
  const verifiedMobile = useSessionStore((state) => state.verifiedMobile);
  const addresses = useSessionStore((state) => state.addresses);
  const defaultAddressId = useSessionStore((state) => state.defaultAddressId);
  const updateProfile = useSessionStore((state) => state.updateProfile);
  const removeAddress = useSessionStore((state) => state.removeAddress);
  const setDefaultAddress = useSessionStore((state) => state.setDefaultAddress);
  const signOut = useSessionStore((state) => state.signOut);

  const cartItems = useCartStore((state) => state.items);
  const clearLocalBookings = useLocalBookingsStore((state) => state.clear);
  const totals = cartTotals(cartItems);

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.name ?? '');
  const [emailDraft, setEmailDraft] = useState(profile?.email ?? '');
  const [draftErrors, setDraftErrors] = useState<{ name?: string; email?: string }>({});

  const openEditor = () => {
    setNameDraft(profile?.name ?? '');
    setEmailDraft(profile?.email ?? '');
    setDraftErrors({});
    setEditing(true);
  };

  const saveProfile = () => {
    const errors: { name?: string; email?: string } = {};
    if (!isValidName(nameDraft)) errors.name = 'Please enter your name.';
    if (emailDraft.trim().length > 0 && !isValidEmail(emailDraft)) {
      errors.email = 'Enter a valid email address.';
    }
    setDraftErrors(errors);
    if (Object.keys(errors).length > 0) return;

    updateProfile({ name: nameDraft.trim(), email: emailDraft.trim() });
    setEditing(false);
    toast.success('Details saved.');
  };

  const handleSignOut = () => {
    signOut();
    clearLocalBookings();
    toast.info('Signed out on this device.');
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Text variant="h2">Account</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ------------------------------------------------------- identity */}
        <Card>
          <Row gap={spacing.md} align="center">
            <View style={styles.avatar}>
              <User size={22} color={colors.primary} />
            </View>
            <View style={styles.identityText}>
              <Text variant="h3" numberOfLines={1}>
                {profile?.name?.trim() || 'Guest'}
              </Text>
              {verifiedMobile ? (
                <Row gap={spacing.xs} align="center">
                  <Text variant="caption" tone="secondary">
                    +91 {formatMobile(verifiedMobile)}
                  </Text>
                  <Badge label="Verified" tone="success" icon={CircleCheck} />
                </Row>
              ) : (
                <Text variant="caption" tone="secondary">
                  Not verified on this device
                </Text>
              )}
              {profile?.email ? (
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {profile.email}
                </Text>
              ) : null}
            </View>
          </Row>

          <Row gap={spacing.sm} style={styles.identityActions}>
            <Button
              label="Edit details"
              variant="outline"
              size="sm"
              onPress={openEditor}
              style={styles.flexButton}
            />
            {verifiedMobile ? null : (
              <Button
                label="Verify number"
                variant="secondary"
                size="sm"
                icon={ShieldCheck}
                onPress={() => router.push('/login')}
                style={styles.flexButton}
              />
            )}
          </Row>
        </Card>

        {/* ----------------------------------------------------------- city */}
        <Card padded={false}>
          <MenuRow
            icon={MapPin}
            title="City"
            subtitle={city?.cityName ?? 'Not selected'}
            onPress={() => router.push('/city')}
          />
          <Divider inset />
          <MenuRow
            icon={ShoppingCart}
            title="Cart"
            subtitle={
              totals.count > 0
                ? `${totals.count} service${totals.count === 1 ? '' : 's'} waiting`
                : 'Empty'
            }
            onPress={() => router.push('/cart')}
          />
        </Card>

        {/* ------------------------------------------------------ addresses */}
        <View>
          <SectionHeader
            title="Saved addresses"
            subtitle={
              addresses.length > 0
                ? 'Used to prefill checkout'
                : 'Addresses you use at checkout are saved here'
            }
          />

          {addresses.length === 0 ? (
            <Card>
              <Text variant="body" tone="secondary">
                No saved addresses yet. The address you enter at checkout is remembered for next
                time.
              </Text>
            </Card>
          ) : (
            <View style={styles.addressList}>
              {addresses.map((saved) => {
                const isDefault = saved.id === defaultAddressId;
                return (
                  <Card key={saved.id}>
                    <Row justify="space-between" align="flex-start" gap={spacing.md}>
                      <View style={styles.addressText}>
                        <Row gap={spacing.sm} align="center">
                          <Text variant="bodySemi" numberOfLines={1}>
                            {saved.label || 'Address'}
                          </Text>
                          {isDefault ? <Badge label="Default" tone="brand" /> : null}
                        </Row>
                        <Text variant="caption" tone="secondary" numberOfLines={3}>
                          {[saved.flat, saved.building, saved.formattedAddress]
                            .filter((part) => part.trim().length > 0)
                            .join(', ')}
                        </Text>
                      </View>

                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${saved.label || 'address'}`}
                        onPress={() => {
                          removeAddress(saved.id);
                          toast.info('Address removed.');
                        }}
                        activeScale={0.9}
                        style={styles.deleteButton}
                      >
                        <Trash2 size={15} color={colors.danger} />
                      </PressableScale>
                    </Row>

                    {!isDefault ? (
                      <Button
                        label="Set as default"
                        variant="ghost"
                        size="sm"
                        onPress={() => {
                          setDefaultAddress(saved.id);
                          toast.success('Default address updated.');
                        }}
                        style={styles.setDefault}
                      />
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )}
        </View>

        {/* --------------------------------------------------------- support */}
        <View>
          <SectionHeader title="Help & support" />
          <Card padded={false}>
            <MenuRow
              icon={PhoneCall}
              title="Call V3 Care"
              subtitle={`+91 ${env.supportPhone}`}
              onPress={() => void Linking.openURL(`tel:+91${env.supportPhone}`)}
            />
            <Divider inset />
            <MenuRow
              icon={MessageCircle}
              title="WhatsApp us"
              subtitle="Chat with our team"
              onPress={() =>
                void Linking.openURL(
                  `https://wa.me/91${env.supportWhatsapp}?text=${encodeURIComponent(
                    'Hi V3 Care, I need help.',
                  )}`,
                )
              }
            />
            <Divider inset />
            <MenuRow
              icon={Mail}
              title="Email us"
              subtitle="Send your query in writing"
              onPress={() => void Linking.openURL('mailto:info@v3care.in')}
            />
          </Card>
        </View>

        {/* ----------------------------------------------------------- legal */}
        <View>
          <SectionHeader title="About" />
          <Card padded={false}>
            <MenuRow
              icon={Globe}
              title="Visit v3care.in"
              subtitle="Services, cities and company details"
              onPress={() => void Linking.openURL(WEBSITE_URL)}
            />
            <Divider inset />
            <MenuRow
              icon={FileText}
              title="Terms & privacy"
              subtitle="How we handle your data"
              onPress={() => void Linking.openURL(`${WEBSITE_URL}/about-us`)}
            />
            <Divider inset />
            <MenuRow
              icon={Trash2}
              title="Delete my account & data"
              subtitle="How to have your details removed"
              onPress={() => void Linking.openURL(`${WEBSITE_URL}/account-deletion`)}
            />
          </Card>
        </View>

        {verifiedMobile ? (
          <Button
            label="Sign out on this device"
            icon={LogOut}
            variant="outline"
            onPress={handleSignOut}
            fullWidth
          />
        ) : null}

        <Text variant="caption" tone="muted" align="center">
          V3 Care · App version 1.0.0
        </Text>
      </ScrollView>

      <Sheet
        visible={editing}
        onClose={() => setEditing(false)}
        title="Your details"
        subtitle="Used to prefill your bookings"
        footer={<Button label="Save details" onPress={saveProfile} fullWidth />}
      >
        <View style={styles.sheetBody}>
          <Input
            label="Full name"
            icon={User}
            placeholder="Your name"
            value={nameDraft}
            onChangeText={(value) => {
              setNameDraft(value);
              setDraftErrors((current) => ({ ...current, name: undefined }));
            }}
            autoCapitalize="words"
            error={draftErrors.name ?? null}
            required
          />
          <Input
            label="Email address"
            icon={Mail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={emailDraft}
            onChangeText={(value) => {
              setEmailDraft(value);
              setDraftErrors((current) => ({ ...current, email: undefined }));
            }}
            error={draftErrors.email ?? null}
          />
          <Text variant="caption" tone="muted">
            To change your mobile number, verify the new one at checkout.
          </Text>
        </View>
      </Sheet>
    </View>
  );
}

function MenuRow({
  icon: Icon,
  title,
  subtitle,
  onPress,
}: {
  icon: typeof MapPin;
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      activeScale={0.99}
      style={styles.menuRow}
    >
      <View style={styles.menuIcon}>
        <Icon size={17} color={colors.primary} />
      </View>
      <View style={styles.menuText}>
        <Text variant="bodyMedium">{title}</Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  header: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.base,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.base,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  identityActions: {
    marginTop: spacing.base,
  },
  flexButton: {
    flex: 1,
  },
  addressList: {
    gap: spacing.md,
  },
  addressText: {
    flex: 1,
    gap: spacing.xs,
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.pill,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  setDefault: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: 0,
  },
  menuRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 62,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  menuIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  menuText: {
    flex: 1,
    gap: 1,
  },
  sheetBody: {
    gap: spacing.md,
    padding: spacing.base,
  },
});
