import type { BadgeTone } from '@/components/ui';

/**
 * Booking status presentation.
 *
 * The CRM stores raw workflow states ("vendor", "rnr", "inspection"). These
 * mappings mirror the website's my-bookings page so a customer sees the same
 * wording in both places.
 */

export const TIMELINE_STEPS = [
  'Booked',
  'Confirmed',
  'Professional assigned',
  'Service underway',
  'Completed',
] as const;

export type StatusMeta = {
  label: string;
  tone: BadgeTone;
  /** Index into TIMELINE_STEPS, or -1 for a cancelled booking. */
  step: number;
  /** One-line explanation of what happens next. */
  hint: string;
};

export function getStatusMeta(status?: string | null): StatusMeta {
  const value = (status ?? '').trim().toLowerCase();

  switch (value) {
    case 'cancel':
    case 'cancelled':
      return {
        label: 'Cancelled',
        tone: 'danger',
        step: -1,
        hint: 'This booking was cancelled. Call us if this looks wrong.',
      };
    case 'completed':
      return {
        label: 'Completed',
        tone: 'success',
        step: 4,
        hint: 'Service completed. Thank you for choosing V3 Care.',
      };
    // The three states the professional sets from their own app on the day of
    // the visit. Without these the booking fell through to "Booked" and the
    // timeline appeared to go backwards while the job was actually happening.
    case 'on the way':
      return {
        label: 'On the way',
        tone: 'info',
        step: 3,
        hint: 'Your professional is on the way to your address.',
      };
    case 'reached':
      return {
        label: 'Professional arrived',
        tone: 'info',
        step: 3,
        hint: 'Your professional has reached your address.',
      };
    case 'in progress':
      return {
        label: 'In progress',
        tone: 'info',
        step: 3,
        hint: 'The service is in progress.',
      };
    case 'postponed':
      return {
        label: 'Postponed',
        tone: 'warning',
        step: 1,
        hint: 'This visit was postponed. Our team will call you with a new slot.',
      };
    case 'vendor':
      return {
        label: 'Professional assigned',
        tone: 'info',
        step: 2,
        hint: 'Your professional is assigned and will arrive in the chosen slot.',
      };
    case 'confirmed':
      return {
        label: 'Confirmed',
        tone: 'info',
        step: 1,
        hint: 'Confirmed. We are assigning a professional for your slot.',
      };
    case 'inspection':
      return {
        label: 'Inspection scheduled',
        tone: 'warning',
        step: 1,
        hint: 'Our team will inspect the site first and then share a final quote.',
      };
    case 'rnr':
      return {
        label: 'Awaiting your response',
        tone: 'warning',
        step: 0,
        hint: 'We tried reaching you. Please call us so we can confirm the slot.',
      };
    default:
      return {
        label: 'Booked',
        tone: 'neutral',
        step: 0,
        hint: 'Received. Our team will call you shortly to confirm.',
      };
  }
}

export type BookingBucket = 'active' | 'completed' | 'cancelled';

export function getBookingBucket(status?: string | null): BookingBucket {
  const value = (status ?? '').trim().toLowerCase();
  if (value === 'cancel' || value === 'cancelled') return 'cancelled';
  if (value === 'completed') return 'completed';
  return 'active';
}

export const BOOKING_FILTERS: Array<{ key: 'all' | BookingBucket; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

/** Payment status shown next to the amount. */
export function getPaymentMeta(status?: string | null): { label: string; tone: BadgeTone } {
  const value = (status ?? '').trim().toLowerCase();
  if (value === 'paid' || value === 'complete' || value === 'completed') {
    return { label: 'Paid', tone: 'success' };
  }
  if (value === 'partial') return { label: 'Partly paid', tone: 'warning' };
  return { label: 'Pay after service', tone: 'neutral' };
}
