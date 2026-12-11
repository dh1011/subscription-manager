import React from 'react';
import { getDaysInMonth, getFirstDayOfMonth } from '../lib/dateUtils';
import { addMonths, subMonths, isSameMonth, format } from 'date-fns';
import { Icon } from '@iconify-icon/react';
import styles from './CalendarGrid.module.css';
import { Subscription as AppSubscription } from '@/types';
import { getBillingDaysInMonth } from '@/lib/recurrence';

interface CalendarSubscription {
  id?: number | string;
  icon?: string;
  color?: string;
  dueDate?: string;
  intervalUnit?: string;
  intervalValue?: number;
}

interface CalendarGridProps {
  subscriptions: AppSubscription[];
  onDateClick: (date: Date) => void;
  currentDate: Date;
  /** When provided, a month header with previous/next/today controls is shown. */
  onMonthChange?: (date: Date) => void;
}

function CalendarGrid({ subscriptions, onDateClick, currentDate, onMonthChange }: CalendarGridProps) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayOfMonth = getFirstDayOfMonth(year, month);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Map subscriptions by date
  const subscriptionsByDate: { [key: number]: CalendarSubscription[] } = {};
  
  subscriptions.forEach(sub => {
    const intervalValue = sub.intervalValue ?? sub.interval_value;

    getBillingDaysInMonth(sub, year, month).forEach(day => {
      if (!subscriptionsByDate[day]) {
        subscriptionsByDate[day] = [];
      }

      subscriptionsByDate[day].push({
        id: sub.id,
        icon: sub.icon,
        color: sub.color,
        dueDate: sub.dueDate || sub.due_date,
        intervalUnit: sub.intervalUnit || sub.interval_unit,
        intervalValue: intervalValue === undefined ? undefined : Number(intervalValue)
      });
    });
  });

  const isCurrentMonth = isSameMonth(currentDate, today);

  return (
    <div className={styles.calendarContainer}>
      {onMonthChange && (
        <div className={styles.calendarHeader}>
          <button
            type="button"
            className={styles.navButton}
            onClick={() => onMonthChange(subMonths(currentDate, 1))}
            aria-label="Previous month"
          >
            <Icon icon="mdi:chevron-left" />
          </button>
          <span className={styles.monthTitle}>{format(currentDate, 'MMMM yyyy')}</span>
          <button
            type="button"
            className={styles.navButton}
            onClick={() => onMonthChange(addMonths(currentDate, 1))}
            aria-label="Next month"
          >
            <Icon icon="mdi:chevron-right" />
          </button>
          {!isCurrentMonth && (
            <button
              type="button"
              className={`${styles.navButton} ${styles.todayButton}`}
              onClick={() => onMonthChange(new Date())}
            >
              Today
            </button>
          )}
        </div>
      )}
      <div className={styles.calendarGrid}>
        {daysOfWeek.map((day) => (
          <div key={day} className={styles.calendarDayHeader}>
            {day}
          </div>
        ))}
        {Array(firstDayOfMonth)
          .fill(null)
          .map((_, index) => (
            <div key={`empty-${index}`} className={`${styles.calendarDay} ${styles.empty}`}></div>
          ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const subs = subscriptionsByDate[day] || [];
          const isToday =
            year === today.getFullYear() &&
            month === today.getMonth() &&
            day === today.getDate();
          return (
            <div
              key={day}
              className={`${styles.calendarDay} ${isToday ? styles.today : ''}`}
              onClick={() => onDateClick(new Date(year, month, day))}
            >
              <div className={styles.dateNumber}>{day}</div>
              <div className={styles.subscriptions}>
                {subs.map((sub, index) => (
                  <Icon
                    key={`${sub.id}-${index}`}
                    icon={`mdi:${sub.icon || 'calendar'}`}
                    className={styles.subscriptionIcon}
                    style={{ color: sub.color || '#fff' }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default CalendarGrid; 
