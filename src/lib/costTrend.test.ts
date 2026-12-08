import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCostTrend } from './costTrend';
import type { Subscription } from '../types';

const sub = (dueDate: string, amount: number, intervalUnit: string, extra: Partial<Subscription> = {}): Subscription => ({
  name: 'x', amount, dueDate, intervalUnit, intervalValue: 1, autopay: false, notify: false, currency: 'EUR', ...extra,
});

const amounts = (...args: Parameters<typeof computeCostTrend>) =>
  computeCostTrend(...args).map((p) => p.amount);

const today = new Date(2026, 11, 8);

test('counts payments after the saved billing date, up to today', () => {
  const subs = [sub('2025-02-28', 6, 'months'), sub('2024-05-05', 70, 'years'), sub('2023-12-09', 49, 'years')];
  assert.deepEqual(amounts(subs, 'month', today), [6, 6, 6, 6, 76, 6, 6, 6, 6, 6, 6, 0]);
  assert.deepEqual(amounts([subs[1], subs[2]], 'year', today), [0, 49, 119, 119, 70]);
});

test('includes the billing date itself and nothing before it', () => {
  assert.deepEqual(amounts([sub('2026-11-08', 5, 'months')], 'month', today).slice(-3), [0, 5, 5]);
  assert.deepEqual(amounts([sub('2027-01-01', 5, 'months')], 'month', today), Array(12).fill(0));
});

test('stops at the end date and skips excluded subscriptions', () => {
  const ended = sub('2026-09-10', 5, 'months', { endDate: '2026-10-10' });
  const excluded = sub('2026-09-10', 100, 'months', { included: false });
  assert.deepEqual(amounts([ended, excluded], 'month', today).slice(-4), [5, 5, 0, 0]);
});

test('end-of-month billing dates do not drift', () => {
  const points = computeCostTrend([sub('2026-01-31', 1, 'months', { endDate: '2026-04-29' })], 'month', today);
  assert.deepEqual(points.filter((p) => p.amount).map((p) => p.key), ['2026-01', '2026-02', '2026-03']);
});

test('weekly view keeps payments across the new year', () => {
  const points = computeCostTrend([sub('2026-12-28', 3, 'weeks')], 'week', new Date(2027, 0, 5));
  assert.equal(points.length, 12);
  assert.deepEqual(points.slice(-2).map((p) => p.amount), [3, 3]);
});
