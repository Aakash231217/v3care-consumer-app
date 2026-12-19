import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createBooking,
  fetchAllServices,
  fetchBranches,
  fetchCategories,
  fetchCategoryServices,
  fetchCustomerBookings,
  fetchServiceDetails,
  fetchServicePrices,
  fetchSubServices,
  fetchTestimonials,
  fetchTimeSlots,
} from './endpoints';
import { isSafeSlug } from '@/lib/validators';

/**
 * Query keys. Kept in one object so invalidation cannot drift from the key a
 * hook actually registered under.
 */
export const queryKeys = {
  branches: ['branches'] as const,
  categories: (branchId: number) => ['categories', branchId] as const,
  allServices: ['all-services'] as const,
  categoryServices: (slug: string, branchId: number) =>
    ['category-services', slug, branchId] as const,
  subServices: (slug: string, branchId: number) => ['sub-services', slug, branchId] as const,
  servicePrices: (slug: string, subSlug: string, branchId: number, date: string) =>
    ['service-prices', slug, subSlug, branchId, date] as const,
  serviceDetails: (slug: string, subSlug: string) => ['service-details', slug, subSlug] as const,
  timeSlots: ['time-slots'] as const,
  testimonials: ['testimonials'] as const,
  customerBookings: (token: string) => ['customer-bookings', token] as const,
};

/** Catalog content changes rarely; keep it warm so tab switches feel instant. */
const CATALOG_STALE_TIME = 10 * 60 * 1000;

export function useBranches() {
  return useQuery({
    queryKey: queryKeys.branches,
    queryFn: fetchBranches,
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useCategories(branchId: number | null) {
  return useQuery({
    queryKey: queryKeys.categories(branchId ?? 0),
    queryFn: () => fetchCategories(branchId as number),
    enabled: branchId != null,
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useAllServices() {
  return useQuery({
    queryKey: queryKeys.allServices,
    queryFn: fetchAllServices,
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useCategoryServices(categorySlug: string | undefined, branchId: number | null) {
  const slug = categorySlug ?? '';
  return useQuery({
    queryKey: queryKeys.categoryServices(slug, branchId ?? 0),
    queryFn: () => fetchCategoryServices(slug, branchId as number),
    enabled: branchId != null && isSafeSlug(slug),
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useSubServices(serviceSlug: string | undefined, branchId: number | null) {
  const slug = serviceSlug ?? '';
  return useQuery({
    queryKey: queryKeys.subServices(slug, branchId ?? 0),
    queryFn: () => fetchSubServices(slug, branchId as number),
    enabled: branchId != null && isSafeSlug(slug),
    staleTime: CATALOG_STALE_TIME,
  });
}

/**
 * Prices are keyed by date as well as service, because the server swaps in the
 * weekend or holiday rate card for the requested date.
 */
export function useServicePrices(params: {
  serviceSlug: string | undefined;
  serviceSubSlug?: string | undefined;
  branchId: number | null;
  serviceDate: string;
}) {
  const slug = params.serviceSlug ?? '';
  const subSlug = params.serviceSubSlug ?? '';
  return useQuery({
    queryKey: queryKeys.servicePrices(slug, subSlug, params.branchId ?? 0, params.serviceDate),
    queryFn: () =>
      fetchServicePrices({
        branchId: params.branchId as number,
        serviceSlug: slug,
        ...(subSlug ? { serviceSubSlug: subSlug } : {}),
        serviceDate: params.serviceDate,
      }),
    enabled: params.branchId != null && isSafeSlug(slug),
    staleTime: 5 * 60 * 1000,
  });
}

export function useServiceDetails(serviceSlug: string | undefined, serviceSubSlug?: string) {
  const slug = serviceSlug ?? '';
  const subSlug = serviceSubSlug ?? '';
  return useQuery({
    queryKey: queryKeys.serviceDetails(slug, subSlug),
    queryFn: () =>
      fetchServiceDetails({
        serviceSlug: slug,
        ...(subSlug ? { serviceSubSlug: subSlug } : {}),
      }),
    enabled: isSafeSlug(slug),
    staleTime: CATALOG_STALE_TIME,
  });
}

/**
 * Reviews are decoration on the home screen: a failure here must stay silent,
 * so no retry and the caller simply renders nothing without data.
 */
export function useTestimonials() {
  return useQuery({
    queryKey: queryKeys.testimonials,
    queryFn: fetchTestimonials,
    staleTime: CATALOG_STALE_TIME,
    retry: 0,
  });
}

export function useTimeSlots() {
  return useQuery({
    queryKey: queryKeys.timeSlots,
    queryFn: fetchTimeSlots,
    staleTime: CATALOG_STALE_TIME,
  });
}

/**
 * Booking history. A code 401 means the token has expired; the screen handles
 * that by clearing the session, so it is returned rather than thrown.
 */
export function useCustomerBookings(token: string | null) {
  return useQuery({
    queryKey: queryKeys.customerBookings(token ?? ''),
    queryFn: () => fetchCustomerBookings(token as string),
    enabled: typeof token === 'string' && token.length > 0,
    staleTime: 60 * 1000,
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBooking,
    onSuccess: () => {
      // The new order should appear the next time history is opened.
      void queryClient.invalidateQueries({ queryKey: ['customer-bookings'] });
    },
  });
}
