/** Input validation shared by the login and checkout forms. */

/** Indian mobile numbers: 10 digits starting 6-9. Matches the website's rule. */
export function isValidMobile(value: string): boolean {
  return /^[6-9]\d{9}$/.test(value.trim());
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidName(value: string): boolean {
  return value.trim().length >= 2;
}

/** Keeps only digits and caps at 10, for the mobile inputs. */
export function sanitizeMobile(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

/** Keeps only digits and caps at 6, for the OTP input. */
export function sanitizeOtp(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6);
}

/**
 * Catalog slugs go straight into a URL path. The CRM answers an unknown slug
 * with a 500, so refuse anything that is not a clean slug before requesting.
 */
export function isSafeSlug(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value);
}
