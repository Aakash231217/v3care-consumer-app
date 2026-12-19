import type { BookingLine } from '@/api/types';
import type { CartItem } from '@/store/cart';
import { todayApiDate } from './dates';

/**
 * Builds the `booking_data` payload for `panel-create-web-booking-out`.
 *
 * The API creates one order row per line and groups them under a single
 * reference, so every line repeats the customer and address fields. Field names
 * and types match the website's payload exactly — the endpoint reads array keys
 * directly with no validation, so a missing key becomes a PHP notice and a null
 * column in the CRM.
 */

/**
 * Booking source recorded on every order.
 *
 * Deliberately "website", the same value the site sends: the CRM's website
 * booking reports filter on `order_refer_by IN ('website')`, so a new value here
 * would make app bookings disappear from those reports. Add an "App" entry to the
 * refer_by master and widen those filters before changing this.
 */
export const BOOKING_SOURCE = 'website';

export type CheckoutDetails = {
  branchId: number;
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  serviceDate: string;
  timeSlot: string;
  /** Full formatted address. */
  address: string;
  /** Google Maps link the field team opens. */
  mapsUrl: string;
  locality: string;
  subLocality: string;
  flat: string;
  building: string;
  landmark: string;
  remarks: string;
};

export function buildBookingLines(items: CartItem[], details: CheckoutDetails): BookingLine[] {
  const orderDate = todayApiDate();

  return items.map((item) => ({
    branch_id: `${details.branchId}`,
    order_date: orderDate,
    order_refer_by: BOOKING_SOURCE,
    order_customer: details.customerName.trim(),
    order_customer_mobile: details.customerMobile.trim(),
    order_customer_email: details.customerEmail.trim(),
    order_service_date: details.serviceDate,
    order_service: `${item.serviceId}`,
    order_service_sub: item.serviceSubId == null ? '' : `${item.serviceSubId}`,
    // ServicePrice row id, or the variant label for seat-count pricing.
    order_service_price_for: item.priceId,
    // The website sends the list rate here and the payable amount in
    // `order_amount`; the CRM shows the difference as the discount given.
    order_service_price: `${item.rate}`,
    order_amount: `${item.amount}`,
    order_time: details.timeSlot,
    order_address: details.address.trim(),
    order_url: details.mapsUrl,
    order_locality: details.locality,
    order_sub_locality: details.subLocality,
    order_flat: details.flat.trim(),
    order_building: details.building.trim(),
    order_landmark: details.landmark.trim(),
    order_remarks: details.remarks.trim(),
    order_comment: '',
    order_km: '0',
    order_advance: '',
    order_discount: '',
    order_custom: '',
    order_custom_price: '',
    order_payment_amount: '',
    order_payment_type: '',
    order_transaction_details: '',
  }));
}
