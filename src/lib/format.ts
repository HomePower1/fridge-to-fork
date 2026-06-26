import type { SpoilageRisk, UrgencyStatus } from '../types';

interface StatusMeta {
  label: string;
  emoji: string;
  className: string; // used as a modifier suffix, e.g. badge--use-today
  description: string;
}

export const STATUS_META: Record<UrgencyStatus, StatusMeta> = {
  'use-today': {
    label: 'Use Today',
    emoji: '🔴',
    className: 'use-today',
    description: 'Use right away — expiring now or already past its date.',
  },
  'use-soon': {
    label: 'Use Soon',
    emoji: '🟠',
    className: 'use-soon',
    description: 'Plan a meal in the next few days.',
  },
  fresh: {
    label: 'Fresh',
    emoji: '🟢',
    className: 'fresh',
    description: 'Plenty of time left.',
  },
  'pantry-stable': {
    label: 'Pantry Stable',
    emoji: '🔵',
    className: 'pantry-stable',
    description: 'Long-lasting staple.',
  },
};

// Order the urgency sections appear on the dashboard.
export const STATUS_ORDER: UrgencyStatus[] = ['use-today', 'use-soon', 'fresh', 'pantry-stable'];

export const RISK_LABEL: Record<SpoilageRisk, string> = {
  low: 'Low spoilage risk',
  medium: 'Medium spoilage risk',
  high: 'High spoilage risk',
};

export function formatDaysLeft(daysLeft: number): string {
  if (daysLeft < 0) {
    const days = Math.abs(daysLeft);
    return `Expired ${days} day${days === 1 ? '' : 's'} ago`;
  }
  if (daysLeft === 0) return 'Expires today';
  return `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`;
}

export function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatWeight(kg: number): string {
  if (kg < 1) return `${Math.round(kg * 1000)} g`;
  return `${kg.toFixed(1)} kg`;
}

export function formatQuantity(quantity: number, unit: string): string {
  const trimmed = unit.trim();
  return trimmed ? `${quantity} ${trimmed}` : `×${quantity}`;
}

export function titleCase(value: string): string {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}
