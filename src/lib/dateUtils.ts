import type { Timestamp } from 'firebase/firestore';
import type { ReminderRecurrence } from '../types';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toDate(value?: Timestamp | Date | string | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value.toDate === 'function') {
    const parsed = value.toDate();
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function formatRelativeTime(value?: Timestamp | Date | string | null): string {
  const date = toDate(value);
  if (!date) return 'Just now';
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatShortDateTime(value?: Timestamp | Date | string | null): string {
  const date = toDate(value);
  if (!date) return 'Just now';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatFriendlyDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatFriendlyTime(timeStr: string): string {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export interface ElapsedDuration {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDays: number;
  isFuture: boolean;
}

export function getElapsedSince(dateStr: string, nowMs: number): ElapsedDuration {
  const [y, m, d] = (dateStr || getTodayKey()).split('-').map(Number);
  const start = new Date(y || 2024, (m || 1) - 1, d || 1, 0, 0, 0);
  const now = new Date(nowMs);
  if (start.getTime() > now.getTime()) {
    const diff = start.getTime() - now.getTime();
    return {
      years: 0,
      months: 0,
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      totalDays: Math.floor(diff / 86400000),
      isFuture: true,
    };
  }

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonthEnd.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.floor((now.getTime() - start.getTime()) / 86400000);

  return {
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days),
    hours: now.getHours(),
    minutes: now.getMinutes(),
    seconds: now.getSeconds(),
    totalDays: Math.max(0, totalDays),
    isFuture: false,
  };
}

export function advanceDueDate(dateStr: string, recurrence: ReminderRecurrence): string {
  const base = dateStr || getTodayKey();
  const [y, m, d] = base.split('-').map(Number);
  const next = new Date(y, (m || 1) - 1, d || 1);
  if (recurrence === 'daily') next.setDate(next.getDate() + 1);
  if (recurrence === 'weekly') next.setDate(next.getDate() + 7);
  if (recurrence === 'monthly') next.setMonth(next.getMonth() + 1);
  const ny = next.getFullYear();
  const nm = String(next.getMonth() + 1).padStart(2, '0');
  const nd = String(next.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function isReminderApproaching(dueDate: string, dueTime: string, completed: boolean): boolean {
  if (completed || !dueDate) return false;
  const [y, m, d] = dueDate.split('-').map(Number);
  const [hh, mm] = (dueTime || '23:59').split(':').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0).getTime();
  const diff = target - Date.now();
  return diff >= -3600000 * 12 && diff <= 86400000;
}

export function isUnlockReady(unlockAt: string): boolean {
  if (!unlockAt) return true;
  const target = new Date(unlockAt).getTime();
  if (Number.isNaN(target)) return true;
  return Date.now() >= target;
}

export function formatUnlockCountdown(unlockAt: string): string {
  const target = new Date(unlockAt).getTime();
  if (Number.isNaN(target)) return '';
  const diff = target - Date.now();
  if (diff <= 0) return 'Ready to open';
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days > 0) return `Opens in ${days}d ${hours}h`;
  const mins = Math.max(1, Math.floor((diff % 3600000) / 60000));
  if (hours > 0) return `Opens in ${hours}h ${mins}m`;
  return `Opens in ${mins}m`;
}
