import { expect, test } from 'vitest';
import { creatableYears, defaultYear } from './years.js';

const december = new Date(2026, 11, 31);
const january = new Date(2027, 0, 1);

test('next year can be made from December', () => {
    expect(creatableYears(december)).toEqual([2026, 2027]);
    expect(creatableYears(january)).toEqual([2027]);
});

test('this year comes first, then the latest', () => {
    expect(defaultYear([2026, 2027], december)).toBe(2026);
    expect(defaultYear([2026, 2027], january)).toBe(2027);
    expect(defaultYear([2025, 2026], january)).toBe(2026);
    expect(defaultYear([], january)).toBe(null);
});
