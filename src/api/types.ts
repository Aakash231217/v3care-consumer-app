/**
 * Response shapes for the `panel-*-out` endpoints the consumer app talks to.
 * Verified against api.v3care.in — note the numeric fields that arrive as
 * strings ("1500"), which is why prices go through toAmount() before any maths.
 */

export type Branch = {
  id: number;
  branch_name: string;
};

export type ServiceSuper = {
  id: number;
  serviceSuper: string;
  serviceSuper_url: string;
  serviceSuper_image: string | null;
  serviceSuper_meta_title?: string | null;
  serviceSuper_meta_description?: string | null;
  serviceSuper_meta_tags?: string | null;
  serviceSuper_keywords?: string | null;
  /** Number of active services in this category for the requested branch. */
  total?: number;
};

export type Service = {
  id: number;
  service: string;
  service_slug: string;
  service_image: string | null;
  service_show_website?: string | null;
  service_meta_title?: string | null;
  service_meta_description?: string | null;
  service_meta_full_length?: string | null;
  /** Only present on the "all services" endpoint. */
  super_service_id?: number;
  serviceSuper_url?: string;
};

export type ServiceSub = {
  id: number;
  service_sub: string;
  service_sub_slug: string;
  service_sub_image: string | null;
};

export type ServicePrice = {
  id: number;
  service_id: number;
  service_sub_id: number | null;
  /** The variant label, e.g. "2 Bathroom Dc" or "3 Seater". */
  service_price_for: string;
  /** Struck-through list price. */
  service_price_rate: string;
  /** Payable amount for the requested date. */
  service_price_amount: string;
  /** "Normal" | "Weekend" | "Holiday" — which rate card was applied. */
  status_label?: string | null;
};

export type ServicePriceResponse = {
  service: Service | null;
  serviceSub: ServiceSub | null;
  serviceprice: ServicePrice[];
};

export type ServiceDetailCard = {
  id: number;
  serviceDetails_name: string;
  serviceDetails: string | null;
  serviceDetails_image: string | null;
  serviceDetails_sort?: number | null;
};

export type ServiceFaq = {
  service_faq_heading: string;
  service_faq_description: string;
};

export type ServiceDetailsResponse = {
  serviceDetails: ServiceDetailCard[];
  serviceFAQ: ServiceFaq[];
  /** Comma-joined list of what the service covers. */
  serviceIncludes: { service_includes: string | null } | null;
};

export type TimeSlot = {
  time_slot: string;
};

/**
 * A customer review the office has published. There is no star rating on these
 * records, so none is shown.
 */
export type Testimonial = {
  testimonial_description: string | null;
  testimonial_user: string | null;
  testimonial_image: string | null;
};

/** One service line inside a customer's booking. */
export type BookingItem = {
  id: number;
  order_ref: string;
  order_ref_group: string | null;
  order_service: string | null;
  order_service_sub: string | null;
  order_service_price_for: string | null;
  order_amount: string | null;
  order_custom: string | null;
  order_status: string | null;
  order_payment_status: string | null;
  order_payment_amount: string | null;
  order_payment_type: string | null;
  order_service_date: string | null;
  order_time: string | null;
  service_image: string | null;
};

/** Bookings are grouped by reference so a multi-service order is one card. */
export type CustomerBooking = {
  order_ref_group: string;
  order_customer: string | null;
  order_customer_mobile: string | null;
  order_customer_email: string | null;
  order_date: string | null;
  order_service_date: string | null;
  order_time: string | null;
  order_status: string | null;
  order_payment_status: string | null;
  order_address: string | null;
  order_url: string | null;
  order_flat: string | null;
  order_building: string | null;
  order_landmark: string | null;
  order_locality: string | null;
  order_sub_locality: string | null;
  order_remarks: string | null;
  total_amount: number;
  items: BookingItem[];
};

/** The envelope the OTP and booking endpoints answer with. */
export type ApiEnvelope<T = unknown> = {
  code: number;
  msg?: string;
} & T;

export type SendOtpResult = {
  ok: boolean;
  /** 404 from the customer-OTP endpoint means "this number has no bookings". */
  code: number;
  message: string;
};

export type VerifyOtpResult = {
  ok: boolean;
  code: number;
  message: string;
  /** Session token for booking history, only from the customer-OTP endpoint. */
  token?: string;
};

/** One line of the `booking_data` array sent to create a booking. */
export type BookingLine = {
  branch_id: string;
  order_date: string;
  order_refer_by: string;
  order_customer: string;
  order_customer_mobile: string;
  order_customer_email: string;
  order_service_date: string;
  order_service: string;
  order_service_sub: string;
  /** ServicePrice row id, or the raw variant label for seat-count pricing. */
  order_service_price_for: string;
  order_service_price: string;
  order_amount: string;
  order_time: string;
  order_address: string;
  order_url: string;
  order_locality: string;
  order_sub_locality: string;
  order_flat: string;
  order_building: string;
  order_landmark: string;
  order_remarks: string;
  order_comment: string;
  order_km: string;
  order_advance: string;
  order_discount: string;
  order_custom: string;
  order_custom_price: string;
  order_payment_amount: string;
  order_payment_type: string;
  order_transaction_details: string;
};

export type CreateBookingResult = {
  ok: boolean;
  code: number;
  message: string;
  /** Group reference, e.g. `V3-2026-2027-1234`. */
  bookingRef?: string;
};
