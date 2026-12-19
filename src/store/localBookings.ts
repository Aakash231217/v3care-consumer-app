import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { BookingItem, CustomerBooking } from '@/api/types';
import { storageKeys } from '@/lib/storage';

/**
 * Bookings this device has placed, cached locally.
 *
 * Reading booking history from the server needs a token from the customer-OTP
 * endpoint, and that endpoint only sends an OTP to numbers that already have
 * bookings. A first-time customer therefore has no way to see the booking they
 * just made until they verify again. Caching the confirmation locally closes
 * that gap: the Bookings tab shows this record immediately and merges it with
 * server history once a token exists.
 */

export type LocalBookingLine = {
  serviceName: string;
  serviceSubName: string;
  priceFor: string;
  amount: number;
};

export type LocalBooking = {
  /** Group reference returned by the API, e.g. `V3-2026-2027-1234`. */
  ref: string;
  /** ISO timestamp of when the booking was placed on this device. */
  placedAt: string;
  mobile: string;
  customerName: string;
  serviceDate: string;
  timeSlot: string;
  address: string;
  total: number;
  lines: LocalBookingLine[];
};

type LocalBookingsState = {
  bookings: LocalBooking[];
  add: (booking: LocalBooking) => void;
  /** Drops locally cached copies that server history now covers. */
  pruneKnown: (serverRefs: string[]) => void;
  clear: () => void;
};

/** Keep the cache small; older bookings are available from server history. */
const MAX_CACHED = 20;

export const useLocalBookingsStore = create<LocalBookingsState>()(
  persist(
    (set) => ({
      bookings: [],

      add: (booking) =>
        set((state) => ({
          bookings: [booking, ...state.bookings.filter((item) => item.ref !== booking.ref)].slice(
            0,
            MAX_CACHED,
          ),
        })),

      pruneKnown: (serverRefs) =>
        set((state) => {
          if (serverRefs.length === 0) return state;
          const known = new Set(serverRefs);
          const bookings = state.bookings.filter((item) => !known.has(item.ref));
          return bookings.length === state.bookings.length ? state : { bookings };
        }),

      clear: () => set({ bookings: [] }),
    }),
    {
      name: storageKeys.localBookings,
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);

/**
 * Shapes a locally cached booking like a server one so both render through the
 * same components.
 *
 * Status is "Booked": the CRM has not moved the order on yet, and this copy is
 * dropped as soon as the real record comes back from the server.
 */
export function localBookingToCustomerBooking(local: LocalBooking): CustomerBooking {
  const items: BookingItem[] = local.lines.map((line, index) => ({
    id: index,
    order_ref: local.ref,
    order_ref_group: local.ref,
    order_service: line.serviceName,
    order_service_sub: line.serviceSubName,
    order_service_price_for: line.priceFor,
    order_amount: `${line.amount}`,
    order_custom: null,
    order_status: 'Booked',
    order_payment_status: 'Pending',
    order_payment_amount: null,
    order_payment_type: null,
    order_service_date: local.serviceDate,
    order_time: local.timeSlot,
    service_image: null,
  }));

  return {
    order_ref_group: local.ref,
    order_customer: local.customerName,
    order_customer_mobile: local.mobile,
    order_customer_email: null,
    order_date: local.placedAt.slice(0, 10),
    order_service_date: local.serviceDate,
    order_time: local.timeSlot,
    order_status: 'Booked',
    order_payment_status: 'Pending',
    order_address: local.address,
    order_url: null,
    order_flat: null,
    order_building: null,
    order_landmark: null,
    order_locality: null,
    order_sub_locality: null,
    order_remarks: null,
    total_amount: local.total,
    items,
  };
}
