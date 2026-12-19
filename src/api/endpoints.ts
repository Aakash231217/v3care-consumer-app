import { apiClient, ApiError } from './client';
import type {
  Branch,
  BookingLine,
  CreateBookingResult,
  CustomerBooking,
  SendOtpResult,
  Service,
  ServiceDetailsResponse,
  ServicePriceResponse,
  ServiceSub,
  ServiceSuper,
  Testimonial,
  TimeSlot,
  VerifyOtpResult,
} from './types';
import { isSafeSlug } from '@/lib/validators';

/**
 * Every consumer-facing API call lives here, one function per endpoint, so the
 * request shapes stay in one place instead of spread across screens.
 *
 * A note on slugs: the catalog endpoints interpolate the slug into the path and
 * the CRM answers an unknown slug with a 500 (it dereferences a null lookup).
 * We validate the slug shape first and raise a clean error instead.
 */

// ---------------------------------------------------------------- catalog

/** Cities V3 Care actively serves (branches with at least one active price). */
export async function fetchBranches(): Promise<Branch[]> {
  const { data } = await apiClient.get<{ branch?: Branch[] }>('panel-fetch-web-branch-out');
  return data.branch ?? [];
}

/** Top-level categories, with a service count for the given branch. */
export async function fetchCategories(branchId: number): Promise<ServiceSuper[]> {
  const { data } = await apiClient.get<{ serviceSuper?: ServiceSuper[] }>(
    `panel-fetch-web-service-super-out/${branchId}`,
  );
  return data.serviceSuper ?? [];
}

/** Every active service across all categories, used for search. */
export async function fetchAllServices(): Promise<Service[]> {
  const { data } = await apiClient.get<{ service?: Service[] }>('panel-fetch-web-service-all-out');
  return data.service ?? [];
}

/** Services inside a category that are actually available in the branch. */
export async function fetchCategoryServices(
  categorySlug: string,
  branchId: number,
): Promise<{ category: ServiceSuper | null; services: Service[] }> {
  assertSlug(categorySlug, 'category');
  const { data } = await apiClient.get<{
    serviceSuper?: ServiceSuper | null;
    service?: Service[] | null;
  }>(`panel-fetch-web-service-out/${encodeURIComponent(categorySlug)}/${branchId}`);
  return { category: data.serviceSuper ?? null, services: data.service ?? [] };
}

/** Sub-services (variants) of a service for the branch; empty when it has none. */
export async function fetchSubServices(
  serviceSlug: string,
  branchId: number,
): Promise<ServiceSub[]> {
  assertSlug(serviceSlug, 'service');
  const { data } = await apiClient.get<{ servicesub?: ServiceSub[] }>(
    `panel-fetch-web-service-sub-out/${encodeURIComponent(serviceSlug)}/${branchId}`,
  );
  return data.servicesub ?? [];
}

/**
 * Price list for a service (optionally a sub-service) on a given date. The date
 * matters: weekend and holiday rate cards are applied server-side and reported
 * back through `status_label`.
 */
export async function fetchServicePrices(params: {
  branchId: number;
  serviceSlug: string;
  serviceSubSlug?: string;
  serviceDate: string;
}): Promise<ServicePriceResponse> {
  assertSlug(params.serviceSlug, 'service');
  if (params.serviceSubSlug) assertSlug(params.serviceSubSlug, 'sub-service');

  const { data } = await apiClient.post<Partial<ServicePriceResponse>>(
    'panel-fetch-web-service-price-out',
    {
      branch_id: params.branchId,
      order_service: params.serviceSlug,
      order_service_sub: params.serviceSubSlug ?? '',
      order_service_date: params.serviceDate,
    },
  );

  return {
    service: data.service ?? null,
    serviceSub: data.serviceSub ?? null,
    serviceprice: data.serviceprice ?? [],
  };
}

/** Marketing content for a service: inclusion cards, FAQs and the includes list. */
export async function fetchServiceDetails(params: {
  serviceSlug: string;
  serviceSubSlug?: string;
}): Promise<ServiceDetailsResponse> {
  assertSlug(params.serviceSlug, 'service');
  const { data } = await apiClient.post<Partial<ServiceDetailsResponse>>(
    'panel-fetch-web-service-details-out',
    {
      service_id: params.serviceSlug,
      service_sub_id: params.serviceSubSlug ?? '',
    },
  );
  return {
    serviceDetails: data.serviceDetails ?? [],
    serviceFAQ: data.serviceFAQ ?? [],
    serviceIncludes: data.serviceIncludes ?? null,
  };
}

/** Bookable arrival windows, e.g. "10 am to 12 pm". */
export async function fetchTimeSlots(): Promise<string[]> {
  const { data } = await apiClient.get<{ timeslot?: TimeSlot[] }>('panel-fetch-timeslot-out');
  return (data.timeslot ?? [])
    .map((slot) => slot.time_slot)
    .filter((slot): slot is string => typeof slot === 'string' && slot.trim().length > 0);
}

/** Published customer reviews, in the order the office sorted them. */
export async function fetchTestimonials(): Promise<Testimonial[]> {
  const { data } = await apiClient.get<{ testimonial?: Testimonial[] }>(
    'panel-fetch-web-testimonial-out',
  );
  return (data.testimonial ?? []).filter(
    (item) => (item.testimonial_description ?? '').trim().length > 0,
  );
}

// ------------------------------------------------------------------- auth

/**
 * OTP for a number that already has bookings. Answers code 404 when the number
 * is unknown, which is how the caller decides to fall back to the booking OTP.
 */
export async function sendCustomerOtp(mobile: string): Promise<SendOtpResult> {
  const { data } = await apiClient.post<{ code?: number; msg?: string }>(
    'panel-send-web-customer-otp',
    { order_customer_mobile: mobile },
  );
  return {
    ok: data.code === 200,
    code: data.code ?? 0,
    message: data.msg ?? '',
  };
}

/** Verifies a customer OTP and returns the token used to read booking history. */
export async function verifyCustomerOtp(mobile: string, otp: string): Promise<VerifyOtpResult> {
  const { data } = await apiClient.post<{ code?: number; msg?: string; token?: string }>(
    'panel-verify-web-customer-otp',
    { order_customer_mobile: mobile, otp_no: otp },
  );
  return {
    ok: data.code === 200 && typeof data.token === 'string',
    code: data.code ?? 0,
    message: data.msg ?? '',
    ...(typeof data.token === 'string' ? { token: data.token } : {}),
  };
}

/** OTP that works for any number, used for first-time customers. */
export async function sendBookingOtp(mobile: string): Promise<SendOtpResult> {
  const { data } = await apiClient.post<{ code?: number; msg?: string }>(
    'panel-create-web-booking-whatsapp-otp',
    { order_customer_mobile: mobile },
  );
  return {
    ok: data.code === 200,
    code: data.code ?? 0,
    message: data.msg ?? '',
  };
}

/** Verifies a booking OTP. No token is issued by this endpoint. */
export async function verifyBookingOtp(mobile: string, otp: string): Promise<VerifyOtpResult> {
  const { data } = await apiClient.post<{ code?: number; msg?: string }>(
    'panel-update-web-booking-whatsapp-otp',
    { order_customer_mobile: mobile, otp_no: otp },
  );
  return {
    ok: data.code === 200,
    code: data.code ?? 0,
    message: data.msg ?? '',
  };
}

/**
 * Tells the office that a number verified an OTP but did not complete the
 * booking, so the lead can be called back. Failure here is never surfaced: it
 * must not block or alarm the customer.
 */
export async function reportAbandonedBooking(mobile: string): Promise<void> {
  try {
    await apiClient.post('panel-send-web-booking-whatsapp', {
      order_customer_mobile: mobile,
    });
  } catch {
    // Intentionally silent.
  }
}

// --------------------------------------------------------------- bookings

/** Booking history for a verified customer token. */
export async function fetchCustomerBookings(token: string): Promise<{
  code: number;
  mobile?: string;
  bookings: CustomerBooking[];
  message?: string;
}> {
  const { data } = await apiClient.post<{
    code?: number;
    msg?: string;
    mobile?: string;
    data?: CustomerBooking[];
  }>('panel-fetch-web-customer-bookings', { token });

  return {
    code: data.code ?? 0,
    ...(data.mobile ? { mobile: data.mobile } : {}),
    bookings: data.data ?? [],
    ...(data.msg ? { message: data.msg } : {}),
  };
}

/**
 * Creates one order per cart line, all sharing a group reference. The API
 * returns that group reference as `bookig_id` (the spelling is the server's).
 */
export async function createBooking(lines: BookingLine[]): Promise<CreateBookingResult> {
  const { data } = await apiClient.post<{
    code?: number;
    msg?: string;
    bookig_id?: string;
  }>('panel-create-web-booking-out', { booking_data: lines });

  return {
    ok: data.code === 200,
    code: data.code ?? 0,
    message: data.msg ?? '',
    ...(data.bookig_id ? { bookingRef: data.bookig_id } : {}),
  };
}

// ---------------------------------------------------------------- helpers

function assertSlug(value: string, label: string): void {
  if (!isSafeSlug(value)) {
    throw new ApiError(`This ${label} is no longer available. Please pick another one.`);
  }
}
