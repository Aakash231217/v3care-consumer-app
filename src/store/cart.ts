import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ServicePrice } from '@/api/types';
import { toAmount } from '@/lib/format';
import { storageKeys } from '@/lib/storage';

/**
 * The cart.
 *
 * One entry per chosen price variant, which mirrors how the CRM stores a
 * booking: `panel-create-web-booking-out` creates one order row per line and
 * groups them under a single reference. There is no quantity field, because the
 * CRM has nowhere to put one — repeat work is expressed by the variant itself
 * ("2 Bathroom Dc", "5 Seater").
 */

export type CartItem = {
  /** Stable identity: one variant of one service/sub-service combination. */
  key: string;
  /**
   * ServicePrice row id, or the variant label for seat-count pricing where no
   * row exists. Sent as `order_service_price_for`.
   */
  priceId: string;
  serviceId: number;
  serviceName: string;
  serviceSlug: string;
  serviceImage: string | null;
  serviceSubId: number | null;
  serviceSubName: string;
  serviceSubSlug: string;
  /** Variant label shown under the service name. */
  priceFor: string;
  /** List price, struck through in the UI. */
  rate: number;
  /** Payable amount. */
  amount: number;
  /** "Normal" | "Weekend" | "Holiday" — which rate card produced `amount`. */
  statusLabel: string | null;
  /**
   * Sofa cleaning is priced per seat on the client. Such a line must not be
   * re-priced from the API when the service date changes, or the per-seat total
   * gets overwritten with a single row amount.
   */
  isSeatBased: boolean;
  seatCount: number | null;
};

type CartState = {
  items: CartItem[];
  /** Branch the cart was built for; prices are branch-specific. */
  branchId: number | null;
  hydrated: boolean;

  addItem: (item: CartItem, branchId: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  /** Replaces prices after a date change, keeping seat-based lines untouched. */
  applyPrices: (prices: ServicePrice[]) => void;
  replaceItems: (items: CartItem[]) => void;
  has: (key: string) => boolean;
  /** Drops the cart when the customer switches to a city with other rates. */
  resetForBranch: (branchId: number) => boolean;
};

/** Identity of a cart line, independent of the price that was current when added. */
export function cartItemKey(params: {
  serviceId: number;
  serviceSubId: number | null;
  priceFor: string;
}): string {
  return `${params.serviceId}:${params.serviceSubId ?? 'none'}:${params.priceFor.trim().toLowerCase()}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      branchId: null,
      hydrated: false,

      addItem: (item, branchId) =>
        set((state) => {
          const existing = state.items.findIndex((entry) => entry.key === item.key);
          const items =
            existing >= 0
              ? state.items.map((entry, index) => (index === existing ? item : entry))
              : [...state.items, item];
          return { items, branchId };
        }),

      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((item) => item.key !== key) })),

      clear: () => set({ items: [] }),

      applyPrices: (prices) =>
        set((state) => ({
          items: state.items.map((item) => {
            if (item.isSeatBased) return item;

            // The row id is stable across dates — the server keeps the id and
            // swaps in the weekend or holiday amount — so match on it first. The
            // service/variant triple is the fallback for lines whose sub-service
            // was not resolved when they were added.
            const byId = prices.find((price) => `${price.id}` === item.priceId);
            const match =
              byId ??
              prices.find(
                (price) =>
                  price.service_id === item.serviceId &&
                  (price.service_sub_id ?? null) === item.serviceSubId &&
                  price.service_price_for.trim().toLowerCase() ===
                    item.priceFor.trim().toLowerCase(),
              );
            if (!match) return item;

            return {
              ...item,
              rate: toAmount(match.service_price_rate),
              amount: toAmount(match.service_price_amount),
              statusLabel: match.status_label ?? null,
            };
          }),
        })),

      replaceItems: (items) => set({ items }),

      has: (key) => get().items.some((item) => item.key === key),

      resetForBranch: (branchId) => {
        const state = get();
        if (state.branchId != null && state.branchId !== branchId && state.items.length > 0) {
          set({ items: [], branchId });
          return true;
        }
        set({ branchId });
        return false;
      },
    }),
    {
      name: storageKeys.cart,
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: (state) => ({ items: state.items, branchId: state.branchId }),
      onRehydrateStorage: () => () => {
        useCartStore.setState({ hydrated: true });
      },
    },
  ),
);

export type CartTotals = {
  count: number;
  payable: number;
  listTotal: number;
  savings: number;
  /** True when any line was priced with a weekend or holiday rate card. */
  hasSurgePricing: boolean;
};

export function cartTotals(items: CartItem[]): CartTotals {
  const payable = items.reduce((sum, item) => sum + item.amount, 0);
  const listTotal = items.reduce((sum, item) => sum + Math.max(item.rate, item.amount), 0);
  return {
    count: items.length,
    payable,
    listTotal,
    savings: Math.max(0, listTotal - payable),
    hasSurgePricing: items.some(
      (item) => item.statusLabel === 'Weekend' || item.statusLabel === 'Holiday',
    ),
  };
}
