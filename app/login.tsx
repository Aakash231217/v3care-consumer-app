import { useLocalSearchParams, useRouter } from 'expo-router';
import { MessageCircle, Phone, ShieldCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { friendlyMessage } from '@/api/client';
import {
  reportAbandonedBooking,
  sendBookingOtp,
  sendCustomerOtp,
  verifyBookingOtp,
  verifyCustomerOtp,
} from '@/api/endpoints';
import {
  Button,
  Card,
  Input,
  OtpInput,
  PressableScale,
  Row,
  ScreenHeader,
  Text,
  useToast,
} from '@/components/ui';
import { formatMobile } from '@/lib/format';
import { isValidMobile, sanitizeMobile } from '@/lib/validators';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

const RESEND_SECONDS = 30;

/**
 * Mobile verification over WhatsApp.
 *
 * Two endpoints can send an OTP and they are not interchangeable:
 *
 *  - `panel-send-web-customer-otp` only sends to numbers that already have
 *    bookings, and its verify step returns the token needed to read booking
 *    history.
 *  - `panel-create-web-booking-whatsapp-otp` sends to any number but issues no
 *    token.
 *
 * So we try the customer endpoint first and fall back to the booking endpoint on
 * its 404. A returning customer therefore gets history access from the same
 * single OTP, and a first-time customer is never blocked from booking.
 */
export default function LoginScreen() {
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ mobile?: string; reason?: string }>();

  const profile = useSessionStore((state) => state.profile);
  const signIn = useSessionStore((state) => state.signIn);

  const [mobile, setMobile] = useState(
    sanitizeMobile(params.mobile ?? profile?.mobile ?? ''),
  );
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  /** Which endpoint sent the current OTP; decides how it is verified. */
  const [mode, setMode] = useState<'customer' | 'booking'>('booking');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  const verifiedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Set once an OTP has actually been sent, for the abandoned-lead alert. */
  const otpSentForRef = useRef<string | null>(null);

  const isCheckout = params.reason === 'checkout';

  const startResendTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setResendIn(RESEND_SECONDS);
    timerRef.current = setInterval(() => {
      setResendIn((current) => {
        if (current <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  };

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  /**
   * A number that asked for an OTP during checkout and then left is a warm lead,
   * so the office is told to call back — the same alert the website raises.
   *
   * Deliberately a mount-only effect reading refs: keying it on `step` would fire
   * the alert when the customer merely went back to correct their number.
   */
  useEffect(
    () => () => {
      const pendingMobile = otpSentForRef.current;
      if (isCheckout && !verifiedRef.current && pendingMobile && isValidMobile(pendingMobile)) {
        void reportAbandonedBooking(pendingMobile);
      }
    },
    [isCheckout],
  );

  const handleSendOtp = async () => {
    if (!isValidMobile(mobile)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setError(null);
    setSending(true);

    try {
      const asCustomer = await sendCustomerOtp(mobile);

      if (asCustomer.ok) {
        otpSentForRef.current = mobile;
        setMode('customer');
        setStep('otp');
        setOtp('');
        startResendTimer();
        toast.success('OTP sent on WhatsApp.');
        return;
      }

      // 404 = no bookings on this number yet, so use the booking OTP instead.
      const asBooking = await sendBookingOtp(mobile);

      if (asBooking.ok) {
        otpSentForRef.current = mobile;
        setMode('booking');
        setStep('otp');
        setOtp('');
        startResendTimer();
        toast.success('OTP sent on WhatsApp.');
        return;
      }

      setError(asBooking.message || asCustomer.message || 'Could not send the OTP. Please try again.');
    } catch (caught) {
      setError(friendlyMessage(caught));
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (code: string) => {
    if (code.length !== 6) {
      setError('Enter the 6-digit code from WhatsApp.');
      return;
    }

    setError(null);
    setVerifying(true);

    try {
      const result =
        mode === 'customer'
          ? await verifyCustomerOtp(mobile, code)
          : await verifyBookingOtp(mobile, code);

      if (!result.ok) {
        setOtp('');
        setError(result.message || 'That code is not valid. Please try again.');
        return;
      }

      verifiedRef.current = true;
      signIn({ mobile, token: result.token ?? null });
      toast.success('Mobile verified.');
      router.back();
    } catch (caught) {
      setOtp('');
      setError(friendlyMessage(caught));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={step === 'mobile' ? 'Verify your mobile' : 'Enter the code'}
        subtitle={
          isCheckout ? 'One quick check before we confirm your booking' : 'To see and manage your bookings'
        }
        onBack={() => {
          if (step === 'otp') {
            setStep('mobile');
            setOtp('');
            setError(null);
            return;
          }
          router.back();
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          {step === 'mobile' ? (
            <>
              <View style={styles.iconRing}>
                <MessageCircle size={22} color={colors.primary} />
              </View>

              <Text variant="h3">We will WhatsApp you a code</Text>
              <Text variant="body" tone="secondary">
                No password to remember. Enter your number and we will send a 6-digit code on
                WhatsApp.
              </Text>

              <Input
                label="Mobile number"
                prefix="+91"
                icon={Phone}
                placeholder="10-digit number"
                keyboardType="number-pad"
                value={mobile}
                onChangeText={(value) => {
                  setMobile(sanitizeMobile(value));
                  setError(null);
                }}
                maxLength={10}
                error={error}
                required
                containerStyle={styles.field}
              />

              <Button
                label="Send code on WhatsApp"
                loading={sending}
                disabled={!isValidMobile(mobile)}
                onPress={() => void handleSendOtp()}
                fullWidth
              />
            </>
          ) : (
            <>
              <View style={styles.iconRing}>
                <ShieldCheck size={22} color={colors.primary} />
              </View>

              <Text variant="h3">Enter the 6-digit code</Text>
              <Text variant="body" tone="secondary">
                Sent on WhatsApp to +91 {formatMobile(mobile)}.
              </Text>

              <View style={styles.otpWrap}>
                <OtpInput
                  value={otp}
                  onChange={(value) => {
                    setOtp(value);
                    setError(null);
                  }}
                  onComplete={(value) => void handleVerify(value)}
                  disabled={verifying}
                  error={error != null}
                />
                {error ? (
                  <Text variant="caption" tone="danger">
                    {error}
                  </Text>
                ) : null}
              </View>

              <Button
                label="Verify and continue"
                loading={verifying}
                disabled={otp.length !== 6}
                onPress={() => void handleVerify(otp)}
                fullWidth
              />

              <Row justify="center" gap={spacing.xs} align="center" style={styles.resendRow}>
                {resendIn > 0 ? (
                  <Text variant="caption" tone="muted">
                    Resend code in {resendIn}s
                  </Text>
                ) : (
                  <PressableScale
                    accessibilityRole="button"
                    onPress={() => void handleSendOtp()}
                    disabled={sending}
                  >
                    <Text variant="captionSemi" tone="brand">
                      {sending ? 'Sending…' : 'Resend code'}
                    </Text>
                  </PressableScale>
                )}
              </Row>

              <PressableScale
                accessibilityRole="button"
                onPress={() => {
                  setStep('mobile');
                  setOtp('');
                  setError(null);
                }}
                style={styles.changeNumber}
              >
                <Text variant="caption" tone="secondary" align="center">
                  Wrong number? Change it
                </Text>
              </PressableScale>
            </>
          )}
        </Card>

        <Text variant="caption" tone="muted" align="center" style={styles.legal}>
          We use your number only to confirm bookings and to send service updates.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  card: {
    gap: spacing.sm,
  },
  iconRing: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    height: 48,
    justifyContent: 'center',
    marginBottom: spacing.sm,
    width: 48,
  },
  field: {
    marginTop: spacing.md,
  },
  otpWrap: {
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  resendRow: {
    marginTop: spacing.md,
  },
  changeNumber: {
    marginTop: spacing.sm,
  },
  legal: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.base,
  },
});
