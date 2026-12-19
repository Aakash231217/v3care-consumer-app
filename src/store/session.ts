import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { storageKeys } from '@/lib/storage';

/**
 * Everything the app remembers about the person using it: the city they picked,
 * their contact details, their saved addresses, and the token that unlocks
 * booking history.
 *
 * There is no customer account in the CRM, so the profile lives on the device
 * and is re-confirmed by WhatsApp OTP at checkout.
 */

export type SelectedCity = {
  branchId: number;
  cityName: string;
};

export type CustomerProfile = {
  name: string;
  mobile: string;
  email: string;
};

export type SavedAddress = {
  id: string;
  /** "Home", "Office" or whatever the customer typed. */
  label: string;
  /** Full formatted address, sent as `order_address`. */
  formattedAddress: string;
  /** House / flat number, sent as `order_flat`. */
  flat: string;
  /** Building or society name, sent as `order_building`. */
  building: string;
  /** Nearby landmark, sent as `order_landmark`. */
  landmark: string;
  locality: string;
  subLocality: string;
  mapsUrl: string;
  pincode: string;
};

type SessionState = {
  city: SelectedCity | null;
  profile: CustomerProfile | null;
  /** Mobile confirmed by OTP in this install. Drives the "logged in" state. */
  verifiedMobile: string | null;
  /** Token from the customer-OTP endpoint; required to read booking history. */
  bookingsToken: string | null;
  addresses: SavedAddress[];
  /** Id of the address to preselect at checkout. */
  defaultAddressId: string | null;
  /** False until the persisted state has been read off disk. */
  hydrated: boolean;

  setCity: (city: SelectedCity) => void;
  setProfile: (profile: CustomerProfile) => void;
  updateProfile: (patch: Partial<CustomerProfile>) => void;
  signIn: (params: { mobile: string; token?: string | null }) => void;
  setBookingsToken: (token: string | null) => void;
  signOut: () => void;
  saveAddress: (address: Omit<SavedAddress, 'id'> & { id?: string }) => SavedAddress;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  isSignedIn: () => boolean;
};

let addressCounter = 0;

/**
 * Ids only need to be unique within this device. Date.now() alone collides when
 * two addresses are saved in the same millisecond, so add a counter.
 */
function nextAddressId(): string {
  addressCounter += 1;
  return `addr-${Date.now()}-${addressCounter}`;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      city: null,
      profile: null,
      verifiedMobile: null,
      bookingsToken: null,
      addresses: [],
      defaultAddressId: null,
      hydrated: false,

      setCity: (city) => set({ city }),

      setProfile: (profile) => set({ profile }),

      updateProfile: (patch) =>
        set((state) => ({
          profile: {
            name: patch.name ?? state.profile?.name ?? '',
            mobile: patch.mobile ?? state.profile?.mobile ?? '',
            email: patch.email ?? state.profile?.email ?? '',
          },
        })),

      signIn: ({ mobile, token }) =>
        set((state) => ({
          verifiedMobile: mobile,
          // Only overwrite an existing token when a new one was issued.
          bookingsToken: token ?? state.bookingsToken,
          profile: {
            name: state.profile?.name ?? '',
            mobile,
            email: state.profile?.email ?? '',
          },
        })),

      setBookingsToken: (token) => set({ bookingsToken: token }),

      /**
       * Clears identity but keeps the city and saved addresses: those are local
       * conveniences, and wiping them would make signing back in feel punitive.
       */
      signOut: () => set({ verifiedMobile: null, bookingsToken: null }),

      saveAddress: (address) => {
        const id = address.id ?? nextAddressId();
        const record: SavedAddress = { ...address, id };
        set((state) => {
          const existingIndex = state.addresses.findIndex((item) => item.id === id);
          const addresses =
            existingIndex >= 0
              ? state.addresses.map((item, index) => (index === existingIndex ? record : item))
              : [record, ...state.addresses];
          return {
            addresses,
            defaultAddressId: state.defaultAddressId ?? id,
          };
        });
        return record;
      },

      removeAddress: (id) =>
        set((state) => {
          const addresses = state.addresses.filter((item) => item.id !== id);
          return {
            addresses,
            defaultAddressId:
              state.defaultAddressId === id ? (addresses[0]?.id ?? null) : state.defaultAddressId,
          };
        }),

      setDefaultAddress: (id) => set({ defaultAddressId: id }),

      isSignedIn: () => {
        const { verifiedMobile } = get();
        return typeof verifiedMobile === 'string' && verifiedMobile.length === 10;
      },
    }),
    {
      name: storageKeys.session,
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: (state) => ({
        city: state.city,
        profile: state.profile,
        verifiedMobile: state.verifiedMobile,
        bookingsToken: state.bookingsToken,
        addresses: state.addresses,
        defaultAddressId: state.defaultAddressId,
      }),
      onRehydrateStorage: () => (state) => {
        // Runs once the persisted slice has been merged, whether or not it existed.
        useSessionStore.setState({ hydrated: true });
        void state;
      },
    },
  ),
);

/** The address to preselect at checkout, if any. */
export function selectDefaultAddress(state: SessionState): SavedAddress | null {
  if (state.addresses.length === 0) return null;
  const preferred = state.addresses.find((address) => address.id === state.defaultAddressId);
  return preferred ?? state.addresses[0] ?? null;
}
