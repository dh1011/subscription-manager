import {
  addMonths, addWeeks, addYears, format,
  startOfMonth, startOfWeek, startOfYear, subMonths, subWeeks, subYears,
} from 'date-fns';
import type { Subscription } from '../types';
import { getOccurrences } from './recurrence';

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

// dueDate is the first charge: count payments forward from it up to today,
// on the same dates as the calendar and reminders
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
    if (!amount) continue;

    for (const payment of getOccurrences(sub, today)) {
      const point = byKey.get(keyOf(payment));
      if (point) point.amount += amount;
    }
  }

  return trend;
}
