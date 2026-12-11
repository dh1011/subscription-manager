import { addDays, addMonths, addWeeks, addYears, getDate, isAfter, isSameMonth, isValid, parseISO, startOfDay } from 'date-fns';
import type { Subscription } from '../types';
import { getSubscriptionEndDate } from './subscriptionDates';

const MAX_OCCURRENCES = 100_000;

export function normalizeIntervalValue(value: number | string | undefined): number | null {
  const parsed = Number(value ?? 1);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
}

export function nextOccurrence(date: Date, value: number, unit: string): Date | null {
  switch (unit) {
    case 'days':
      return addDays(date, value);
    case 'weeks':
      return addWeeks(date, value);
    case 'months':
      return addMonths(date, value);
    case 'years':
      return addYears(date, value);
    default:
      return null;
  }
}

/**
 * Billing dates from the first charge up to `until` (and the end date, if any).
 * Each date is stepped from the previous one, as reminders do, so a charge on
 * Jan 31 moves to Feb 28 and stays on the 28th.
 */
export function getOccurrences(subscription: Subscription, until: Date): Date[] {
  const dueDateValue = subscription.dueDate || subscription.due_date;
  if (!dueDateValue) return [];

  const first = startOfDay(parseISO(dueDateValue));
  const intervalValue = normalizeIntervalValue(subscription.intervalValue ?? subscription.interval_value);
  const intervalUnit = subscription.intervalUnit || subscription.interval_unit;
  if (!isValid(first) || !intervalValue || !intervalUnit) return [];

  const endDate = getSubscriptionEndDate(subscription);
  const last = endDate && endDate < until ? endDate : until;
  const occurrences: Date[] = [];
  let occurrence: Date | null = first;

  while (occurrence && !isAfter(occurrence, last) && occurrences.length < MAX_OCCURRENCES) {
    occurrences.push(occurrence);
    const following = nextOccurrence(occurrence, intervalValue, intervalUnit);
    occurrence = following && isAfter(following, occurrence) ? following : null;
  }

  return occurrences;
}

/** Days of the given month (0-based) on which the subscription is charged. */
export function getBillingDaysInMonth(subscription: Subscription, year: number, month: number): number[] {
  const monthStart = new Date(year, month, 1);
  return getOccurrences(subscription, new Date(year, month + 1, 0))
    .filter(date => isSameMonth(date, monthStart))
    .map(date => getDate(date));
}
