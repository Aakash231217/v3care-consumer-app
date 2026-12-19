import * as Location from 'expo-location';

import { env, hasMapsKey } from './env';

/**
 * Address lookup for the checkout screen.
 *
 * The website uses the Google Maps JS SDK for this; on device we call the same
 * Places and Geocoding REST APIs directly. Every function degrades gracefully:
 * without a Maps key, or when a request fails, the customer can still type
 * their address by hand — address entry must never become a dead end.
 */

export type PlaceSuggestion = {
  placeId: string;
  /** Bold part of the suggestion, e.g. "Indiranagar". */
  primaryText: string;
  /** Rest of the suggestion, e.g. "Bengaluru, Karnataka, India". */
  secondaryText: string;
  description: string;
};

export type ResolvedAddress = {
  /** Full formatted address, stored as `order_address`. */
  formattedAddress: string;
  /** Google Maps link the field team opens, stored as `order_url`. */
  mapsUrl: string;
  /** City, stored as `order_locality`. */
  locality: string;
  /** Neighbourhood, stored as `order_sub_locality`. */
  subLocality: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
};

type AddressComponent = {
  long_name: string;
  short_name: string;
  types: string[];
};

const PLACES_BASE = 'https://maps.googleapis.com/maps/api/place';
const GEOCODE_BASE = 'https://maps.googleapis.com/maps/api/geocode/json';
const REQUEST_TIMEOUT = 12_000;

/** Autocomplete suggestions for what the customer has typed, restricted to India. */
export async function fetchPlaceSuggestions(
  input: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const query = input.trim();
  if (!hasMapsKey || query.length < 3) return [];

  const url =
    `${PLACES_BASE}/autocomplete/json?input=${encodeURIComponent(query)}` +
    `&components=country:in&key=${env.googleMapsKey}`;

  const body = await getJson<{
    status?: string;
    predictions?: Array<{
      place_id?: string;
      description?: string;
      structured_formatting?: { main_text?: string; secondary_text?: string };
    }>;
  }>(url, signal);

  if (!body || body.status !== 'OK') return [];

  return (body.predictions ?? [])
    .filter((prediction) => typeof prediction.place_id === 'string')
    .map((prediction) => ({
      placeId: prediction.place_id as string,
      primaryText: prediction.structured_formatting?.main_text ?? prediction.description ?? '',
      secondaryText: prediction.structured_formatting?.secondary_text ?? '',
      description: prediction.description ?? '',
    }));
}

/** Expands a suggestion into the address fields a booking needs. */
export async function fetchPlaceDetails(placeId: string): Promise<ResolvedAddress | null> {
  if (!hasMapsKey) return null;

  const url =
    `${PLACES_BASE}/details/json?place_id=${encodeURIComponent(placeId)}` +
    `&fields=formatted_address,url,address_component,geometry&key=${env.googleMapsKey}`;

  const body = await getJson<{
    status?: string;
    result?: {
      formatted_address?: string;
      url?: string;
      address_components?: AddressComponent[];
      geometry?: { location?: { lat?: number; lng?: number } };
    };
  }>(url);

  if (!body || body.status !== 'OK' || !body.result) return null;

  const result = body.result;
  const parts = readComponents(result.address_components ?? []);
  const latitude = result.geometry?.location?.lat;
  const longitude = result.geometry?.location?.lng;

  return {
    formattedAddress: result.formatted_address ?? '',
    mapsUrl: result.url ?? mapsLinkFor(placeId, latitude, longitude),
    ...parts,
    ...(typeof latitude === 'number' ? { latitude } : {}),
    ...(typeof longitude === 'number' ? { longitude } : {}),
  };
}

/**
 * Reverse-geocodes the device location.
 *
 * Google returns several results for one coordinate (Plus Code, street address,
 * route, locality). A Plus Code reads as "X9H7+CH Nagenahalli" in the address
 * field, so prefer a street-level result and fall back through the list. When
 * the HTTP call is unavailable, the OS geocoder is used instead.
 */
export async function resolveCurrentLocation(): Promise<
  { ok: true; address: ResolvedAddress } | { ok: false; reason: LocationFailure }
> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== Location.PermissionStatus.GRANTED) {
    return { ok: false, reason: 'permission-denied' };
  }

  let position: Location.LocationObject;
  try {
    position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  } catch {
    return { ok: false, reason: 'position-unavailable' };
  }

  const { latitude, longitude } = position.coords;

  if (hasMapsKey) {
    const fromGoogle = await reverseGeocodeWithGoogle(latitude, longitude);
    if (fromGoogle) return { ok: true, address: fromGoogle };
  }

  const fromDevice = await reverseGeocodeWithDevice(latitude, longitude);
  if (fromDevice) return { ok: true, address: fromDevice };

  return { ok: false, reason: 'lookup-failed' };
}

export type LocationFailure = 'permission-denied' | 'position-unavailable' | 'lookup-failed';

export function locationFailureMessage(reason: LocationFailure): string {
  switch (reason) {
    case 'permission-denied':
      return 'Location access is off. Turn it on in Settings, or type your address instead.';
    case 'position-unavailable':
      return 'We could not get your location right now. Please type your address instead.';
    case 'lookup-failed':
      return 'We could not read an address from your location. Please type it instead.';
  }
}

/**
 * Detects which city the customer is in, so the city picker can preselect it.
 * Returns the locality name only, or null when it cannot be determined.
 */
export async function detectCityName(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== Location.PermissionStatus.GRANTED) return null;

  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Low,
    });
    const { latitude, longitude } = position.coords;

    if (hasMapsKey) {
      const address = await reverseGeocodeWithGoogle(latitude, longitude);
      if (address?.locality) return address.locality;
    }

    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    return place?.city ?? place?.subregion ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- internals

async function reverseGeocodeWithGoogle(
  latitude: number,
  longitude: number,
): Promise<ResolvedAddress | null> {
  const url = `${GEOCODE_BASE}?latlng=${latitude},${longitude}&key=${env.googleMapsKey}`;

  const body = await getJson<{
    status?: string;
    results?: Array<{
      formatted_address?: string;
      place_id?: string;
      types?: string[];
      address_components?: AddressComponent[];
    }>;
  }>(url);

  if (!body || body.status !== 'OK' || !body.results?.length) return null;

  const results = body.results;
  const preferred = ['street_address', 'premise', 'subpremise', 'route'];

  let chosen = results.find((result) => preferred.some((type) => result.types?.includes(type)));
  if (!chosen) chosen = results.find((result) => !result.types?.includes('plus_code'));
  if (!chosen) chosen = results[0];
  if (!chosen) return null;

  // locality / sublocality are not always on the street-level result, so scan
  // every result until both are found.
  const merged = results.flatMap((result) => result.address_components ?? []);
  const parts = readComponents(merged);

  return {
    formattedAddress: chosen.formatted_address ?? '',
    mapsUrl: mapsLinkFor(chosen.place_id, latitude, longitude),
    ...parts,
    latitude,
    longitude,
  };
}

async function reverseGeocodeWithDevice(
  latitude: number,
  longitude: number,
): Promise<ResolvedAddress | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!place) return null;

    const formattedAddress = [
      place.name,
      place.street,
      place.district,
      place.city,
      place.region,
      place.postalCode,
    ]
      .map((part) => (part ?? '').trim())
      .filter((part) => part.length > 0)
      .join(', ');

    if (formattedAddress.length === 0) return null;

    return {
      formattedAddress,
      mapsUrl: mapsLinkFor(undefined, latitude, longitude),
      locality: place.city ?? place.subregion ?? '',
      subLocality: place.district ?? '',
      pincode: place.postalCode ?? '',
      latitude,
      longitude,
    };
  } catch {
    return null;
  }
}

/** Pulls the fields the CRM stores out of Google address components. */
function readComponents(components: AddressComponent[]): {
  locality: string;
  subLocality: string;
  pincode: string;
} {
  let locality = '';
  let subLocality = '';
  let pincode = '';

  for (const component of components) {
    const types = component.types ?? [];
    if (!subLocality && types.includes('sublocality_level_1')) subLocality = component.short_name;
    if (!subLocality && types.includes('sublocality')) subLocality = component.short_name;
    if (!locality && types.includes('locality')) locality = component.short_name;
    if (!pincode && types.includes('postal_code')) pincode = component.long_name;
  }

  return { locality, subLocality, pincode };
}

function mapsLinkFor(placeId?: string, latitude?: number, longitude?: number): string {
  if (placeId) return `https://www.google.com/maps/place/?q=place_id:${placeId}`;
  if (typeof latitude === 'number' && typeof longitude === 'number') {
    return `https://www.google.com/maps?q=${latitude},${longitude}`;
  }
  return '';
}

/** fetch with a timeout, returning null instead of throwing. */
async function getJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
