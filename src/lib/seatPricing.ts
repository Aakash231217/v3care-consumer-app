import type { ServicePrice } from '@/api/types';

/**
 * Sofa cleaning is quoted per seat rather than from a fixed price row.
 *
 * These rates mirror the website's ServiceDetails page exactly — if they drift,
 * the same sofa costs two different amounts on web and in the app. Order
 * matters: the first sub-service name that matches wins, so "recliner" is
 * checked before the generic fabric/leather entries.
 *
 * The CRM has price rows for the common seat counts; higher counts have no row,
 * which is why the booking payload falls back to sending the label itself
 * ("7 Seater") as `order_service_price_for`.
 */

const MIN_SEATS = 3;
const MAX_SEATS = 20;

type SeatPlan = {
  /** Substring matched against the sub-service name, lower-cased. */
  match: string;
  /** Payable amount per seat. */
  price: number;
  /** List rate per seat, shown struck through. */
  rate: number;
};

const SEAT_PLANS: SeatPlan[] = [
  { match: 'recliner', price: 599, rate: 699 },
  { match: 'leather', price: 399, rate: 499 },
  { match: 'fabric', price: 299, rate: 399 },
];

export type SeatPricing = {
  minSeats: number;
  maxSeats: number;
  pricePerSeat: number;
  ratePerSeat: number;
};

/**
 * Returns per-seat pricing when this service/sub-service pair is seat-based, or
 * null when it uses the normal price list.
 */
export function resolveSeatPricing(params: {
  serviceName: string | null | undefined;
  subServiceName: string | null | undefined;
  hasPriceRows: boolean;
}): SeatPricing | null {
  if (!params.hasPriceRows) return null;
  if (!/sofa/i.test(params.serviceName ?? '')) return null;

  const subName = (params.subServiceName ?? '').toLowerCase();
  const plan = SEAT_PLANS.find((candidate) => subName.includes(candidate.match));
  if (!plan) return null;

  return {
    minSeats: MIN_SEATS,
    maxSeats: MAX_SEATS,
    pricePerSeat: plan.price,
    ratePerSeat: plan.rate,
  };
}

export function seatLabel(seatCount: number): string {
  return `${seatCount} Seater`;
}

/**
 * The value sent as `order_service_price_for`: a real ServicePrice row id when
 * the CRM has one for this seat count, otherwise the label. The server resolves
 * the label itself when no row matches.
 */
export function seatPriceIdentifier(seatCount: number, prices: ServicePrice[]): string {
  const label = seatLabel(seatCount).toLowerCase();
  const row = prices.find((price) => price.service_price_for.trim().toLowerCase() === label);
  return row ? `${row.id}` : seatLabel(seatCount);
}
