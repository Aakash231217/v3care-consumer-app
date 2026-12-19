import { useQueries } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { fetchServicePrices } from './endpoints';
import { queryKeys } from './queries';
import type { ServicePrice } from './types';
import { useCartStore } from '@/store/cart';
import { isSafeSlug } from '@/lib/validators';

/**
 * Re-prices the cart for a chosen service date.
 *
 * Weekend and holiday rate cards are applied server-side, so the amount shown
 * when a service was added (today's rate) can be wrong for the date the customer
 * actually picks. This requests the rates for that date, one request per distinct
 * service/sub-service pair in the cart, and writes them back onto the lines.
 *
 * Seat-based lines are skipped by the store, since their price is computed per
 * seat on the client.
 */
export function useCartPricing(serviceDate: string, branchId: number | null) {
  const items = useCartStore((state) => state.items);
  const applyPrices = useCartStore((state) => state.applyPrices);

  /** One entry per service/sub-service pair, so a 5-line cart is not 5 requests. */
  const groups = useMemo(() => {
    const seen = new Map<string, { serviceSlug: string; serviceSubSlug: string }>();
    for (const item of items) {
      if (item.isSeatBased) continue;
      if (!isSafeSlug(item.serviceSlug)) continue;
      const key = `${item.serviceSlug}::${item.serviceSubSlug}`;
      if (!seen.has(key)) {
        seen.set(key, { serviceSlug: item.serviceSlug, serviceSubSlug: item.serviceSubSlug });
      }
    }
    return [...seen.values()];
  }, [items]);

  const results = useQueries({
    queries: groups.map((group) => ({
      queryKey: queryKeys.servicePrices(
        group.serviceSlug,
        group.serviceSubSlug,
        branchId ?? 0,
        serviceDate,
      ),
      queryFn: () =>
        fetchServicePrices({
          branchId: branchId as number,
          serviceSlug: group.serviceSlug,
          ...(group.serviceSubSlug ? { serviceSubSlug: group.serviceSubSlug } : {}),
          serviceDate,
        }),
      enabled: branchId != null && serviceDate.length > 0,
      staleTime: 5 * 60 * 1000,
    })),
  });

  const isFetching = results.some((result) => result.isFetching);
  const isError = results.some((result) => result.isError);

  /**
   * Flattened rows from every settled request. Kept as a memo keyed on the data
   * so the effect below does not re-run on unrelated renders.
   */
  const prices = useMemo<ServicePrice[]>(() => {
    const rows: ServicePrice[] = [];
    for (const result of results) {
      if (result.data?.serviceprice) rows.push(...result.data.serviceprice);
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results.map((result) => result.dataUpdatedAt).join('|')]);

  useEffect(() => {
    if (isFetching || prices.length === 0) return;
    applyPrices(prices);
  }, [applyPrices, isFetching, prices]);

  return { isFetching, isError };
}
