/** Formatting helpers. Everything user-facing goes through here. */

/** `1499` -> `₹1,499`. Non-numeric input renders as `₹0` rather than `₹NaN`. */
export function formatCurrency(value: number | string | null | undefined): string {
  return `₹${formatAmountNumber(toAmount(value))}`;
}

/** `1499` -> `1,499` (Indian digit grouping, no symbol). */
export function formatAmountNumber(value: number): string {
  const rounded = Math.round(value);
  return rounded.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/**
 * The API returns prices as strings ("1499", sometimes "" or null). A bare
 * parseFloat poisons every downstream sum with NaN, so coerce here.
 */
export function toAmount(value: number | string | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value !== 'string') return 0;
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Percentage saved between the list rate and the payable amount. */
export function discountPercent(rate: number | string, amount: number | string): number {
  const r = toAmount(rate);
  const a = toAmount(amount);
  if (r <= 0 || a <= 0 || a >= r) return 0;
  return Math.round(((r - a) / r) * 100);
}

/** `2026-08-25` -> `25 Aug 2026`. Unparseable input is returned unchanged. */
export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = parseApiDate(value);
  if (!date) return value;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** `2026-08-25` -> `Tue, 25 Aug`. */
export function formatDateShort(value?: string | null): string {
  if (!value) return '—';
  const date = parseApiDate(value);
  if (!date) return value;
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * The API sends dates as `YYYY-MM-DD` and occasionally `YYYY-MM-DD HH:mm:ss`.
 * `new Date('2026-08-25')` is parsed as UTC midnight, which renders as the
 * previous day in IST — so build the date from its parts instead.
 */
export function parseApiDate(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (match) {
    const [, y, m, d] = match;
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/** `9880778585` -> `98807 78585`, for read-back confirmation. */
export function formatMobile(value: string): string {
  const digits = value.replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return value;
  return `${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** Collapses the address parts of a booking into one line. */
export function joinAddress(...parts: Array<string | null | undefined>): string {
  return parts
    .map((part) => (part ?? '').trim())
    .filter((part) => part.length > 0 && part !== 'null')
    .join(', ');
}

/** Title-cases an API label that may arrive in mixed case ("PENDING"). */
export function titleCase(value?: string | null): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word.length > 0 ? word[0]!.toUpperCase() + word.slice(1) : word))
    .join(' ');
}

/** Strips the HTML the CRM's rich-text editor stores, for plain-text display. */
export function stripHtml(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Splits the CRM's comma-joined "includes" field into clean bullet points. */
export function parseIncludes(value?: string | null): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item !== 'null');
}
