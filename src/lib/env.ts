/**
 * Runtime configuration. Values come from EXPO_PUBLIC_* env vars, which Expo
 * inlines at build time; the fallbacks are the production values so a missing
 * .env never produces a blank app.
 */
const raw = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  storageUrl: process.env.EXPO_PUBLIC_STORAGE_URL,
  googleMapsKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY,
  supportPhone: process.env.EXPO_PUBLIC_SUPPORT_PHONE,
  supportWhatsapp: process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP,
  googleReviewUrl: process.env.EXPO_PUBLIC_GOOGLE_REVIEW_URL,
};

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

export const env = {
  apiUrl: trimTrailingSlash(raw.apiUrl || 'https://api.v3care.in'),
  storageUrl: trimTrailingSlash(raw.storageUrl || 'https://storage.googleapis.com/v3care-uploads'),
  googleMapsKey: raw.googleMapsKey || '',
  supportPhone: raw.supportPhone || '9880778585',
  supportWhatsapp: raw.supportWhatsapp || '9880778585',
  /**
   * Write-a-review page for the V3 Care listing on Google. The same link the
   * office sends customers on WhatsApp after a completed service (the API's
   * `v3care.google_review_url`), so both prompts collect reviews in one place.
   */
  googleReviewUrl:
    raw.googleReviewUrl ||
    'https://search.google.com/local/writereview?placeid=ChIJn3FMSYMUrjsRVwIeab52VNk',
} as const;

/** True when address autocomplete / reverse geocoding can be used. */
export const hasMapsKey = env.googleMapsKey.length > 0;

/**
 * Image folders inside the storage bucket. These names are set by the CRM's
 * upload paths — changing one here silently breaks every image of that kind.
 */
export const imageUrl = {
  serviceSuper: (file?: string | null) => storagePath('service_super', file),
  service: (file?: string | null) => storagePath('service', file),
  serviceSub: (file?: string | null) => storagePath('service_sub', file),
  placeholder: `${env.storageUrl}/no_image.jpg`,
};

function storagePath(folder: string, file?: string | null): string | null {
  if (!file || file === 'null' || file.trim().length === 0) return null;
  // Filenames in the bucket contain spaces ("Bathroom Cleaning.jpg").
  return `${env.storageUrl}/${folder}/${encodeURIComponent(file.trim())}`;
}
