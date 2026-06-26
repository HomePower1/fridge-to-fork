import { describe, expect, it } from 'vitest';
import {
  formatDaysLeft,
  formatMoney,
  formatQuantity,
  formatShortDate,
  formatWeight,
  titleCase,
} from '../format';

describe('formatDaysLeft', () => {
  it('describes future, today and past dates', () => {
    expect(formatDaysLeft(5)).toBe('5 days left');
    expect(formatDaysLeft(1)).toBe('1 day left');
    expect(formatDaysLeft(0)).toBe('Expires today');
    expect(formatDaysLeft(-1)).toBe('Expired 1 day ago');
    expect(formatDaysLeft(-3)).toBe('Expired 3 days ago');
  });
});

describe('formatShortDate', () => {
  it('formats an ISO date and tolerates bad input', () => {
    expect(formatShortDate('2026-06-29')).toMatch(/29/);
    expect(formatShortDate('not-a-date')).toBe('not-a-date');
  });
});

describe('formatMoney / formatWeight / formatQuantity', () => {
  it('formats money', () => {
    expect(formatMoney(8.5)).toBe('$8.50');
    expect(formatMoney(0)).toBe('$0.00');
  });

  it('formats weight in g or kg', () => {
    expect(formatWeight(0.15)).toBe('150 g');
    expect(formatWeight(1.2)).toBe('1.2 kg');
  });

  it('formats quantity with and without a unit', () => {
    expect(formatQuantity(2, 'bag')).toBe('2 bag');
    expect(formatQuantity(3, '')).toBe('×3');
  });
});

describe('titleCase', () => {
  it('capitalizes each word', () => {
    expect(titleCase('chicken breast')).toBe('Chicken Breast');
    expect(titleCase('greek yogurt')).toBe('Greek Yogurt');
  });
});
