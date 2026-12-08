import {
  addDays, addMonths, addWeeks, addYears, format, parseISO,
  startOfMonth, startOfWeek, startOfYear, subMonths, subWeeks, subYears,
} from 'date-fns';
import type { Subscription } from '../types';
import { isOnOrBeforeSubscriptionEnd } from './subscriptionDates';

export type TrendPeriod = 'week' | 'month' | 'year';

export interface TrendPoint {
  name: string;
  key: string;
  amount: number;
}

const PERIODS = {
  week: { points: 12, start: startOfWeek, back: subWeeks, forward: addWeeks, key: 'yyyy-MM-dd', label: 'ww' },
  month: { points: 12, start: startOfMonth, back: subMonths, forward: addMonths, key: 'yyyy-MM', label: 'MMM' },
  year: { points: 5, start: startOfYear, back: subYears, forward: addYears, key: 'yyyy', label: 'yyyy' },
};

const ADD = { days: addDays, weeks: addWeeks, months: addMonths, years: addYears };

// dueDate is the first charge: count payments forward from it up to today
export function computeCostTrend(
  subscriptions: Subscription[],
  period: TrendPeriod,
  today = new Date()
): TrendPoint[] {
  const { points, start, back, forward, key, label } = PERIODS[period];
  const first = start(back(today, points - 1));
  const keyOf = (date: Date) => format(start(date), key);

  const trend: TrendPoint[] = Array.from({ length: points }, (_, i) => {
    const date = forward(first, i);
    return { name: format(date, label), key: keyOf(date), amount: 0 };
  });
  const byKey = new Map(trend.map((point) => [point.key, point]));

  for (const sub of subscriptions) {
    if (sub.included === false) continue;

    const amount = Number(sub.amount);
    const anchor = parseISO(sub.dueDate || sub.due_date || '');
    const every = sub.intervalValue || sub.interval_value || 1;
    const unit = sub.intervalUnit || sub.interval_unit || 'months';
    const add = ADD[unit as keyof typeof ADD] ?? addMonths;
    if (!amount || isNaN(anchor.getTime()) || every <= 0) continue;

    // Always step from the anchor so the 31st does not drift to the 28th
    for (let n = 0; ; n++) {
      const payment = add(anchor, n * every);
      if (payment > today || !isOnOrBeforeSubscriptionEnd(payment, sub)) break;
      const point = byKey.get(keyOf(payment));
      if (point) point.amount += amount;
    }
  }

  return trend;
}
