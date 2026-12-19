/** Date helpers for the booking flow. All dates are handled in local time. */

export type DateOption = {
  /** `YYYY-MM-DD`, the format every booking endpoint expects. */
  value: string;
  /** `Mon`, or `Today` / `Tomorrow` for the first two entries. */
  dayLabel: string;
  /** Day of month, e.g. `25`. */
  dateLabel: string;
  /** `Aug` */
  monthLabel: string;
  isToday: boolean;
  isTomorrow: boolean;
  /** Saturday or Sunday — priced differently when weekend pricing is on. */
  isWeekend: boolean;
};

/** `YYYY-MM-DD` for a Date, in local time (not UTC — see parseApiDate). */
export function toApiDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function todayApiDate(): string {
  return toApiDate(today());
}

/**
 * The horizontal date strip on the checkout screen. Starts today, because the
 * CRM accepts same-day bookings and the slot list is filtered separately.
 */
export function buildDateOptions(days = 21, from: Date = today()): DateOption[] {
  const options: DateOption[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    const weekday = date.getDay();
    options.push({
      value: toApiDate(date),
      dayLabel:
        offset === 0
          ? 'Today'
          : offset === 1
            ? 'Tomorrow'
            : date.toLocaleDateString('en-IN', { weekday: 'short' }),
      dateLabel: `${date.getDate()}`,
      monthLabel: date.toLocaleDateString('en-IN', { month: 'short' }),
      isToday: offset === 0,
      isTomorrow: offset === 1,
      isWeekend: weekday === 0 || weekday === 6,
    });
  }
  return options;
}

/**
 * Slots are plain labels from the CRM ("10 am to 12 pm"). For a same-day
 * booking, a slot whose window has already started is not bookable — parse the
 * start hour so those can be disabled instead of failing after submit.
 */
export function slotStartHour(slot: string): number | null {
  const match = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(slot);
  if (!match) return null;
  const rawHour = Number(match[1]);
  const meridiem = (match[3] ?? '').toLowerCase();
  if (!Number.isFinite(rawHour)) return null;
  let hour = rawHour % 12;
  if (meridiem === 'pm') hour += 12;
  return hour;
}

/** True when the slot can still be booked for the given date. */
export function isSlotBookable(slot: string, dateValue: string, now: Date = new Date()): boolean {
  if (dateValue !== toApiDate(now)) return true;
  const startHour = slotStartHour(slot);
  if (startHour == null) return true;
  // Require a little lead time rather than allowing a slot that starts in minutes.
  return startHour > now.getHours() + 1;
}
