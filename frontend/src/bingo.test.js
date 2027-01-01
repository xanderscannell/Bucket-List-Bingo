import { describe, expect, it } from 'vitest';
import { completedLines, countBingos, toItemIndex } from './bingo.js';
import { shortDate, today } from './utils.js';

const items = (...positions) => positions.map(toItemIndex);

describe('bingos', () => {
    it('counts rows, columns and both diagonals', () => {
        expect(countBingos([])).toBe(0);
        expect(countBingos(items(20, 21, 22, 23, 24))).toBe(1);
        expect(countBingos(items(4, 9, 14, 19, 24))).toBe(1);
        expect(countBingos(items(0, 1, 2, 3))).toBe(0);
        expect(countBingos(Array.from({ length: 24 }, (_, i) => i))).toBe(12);
    });

    it('treats the free space as marked', () => {
        expect(completedLines(items(10, 11, 13, 14))).toEqual([[10, 11, 12, 13, 14]]);
        expect(countBingos(items(0, 6, 18, 24))).toBe(1);
        expect(countBingos(items(4, 8, 16, 20))).toBe(1);
    });
});

describe('dates', () => {
    const evening = new Date(2026, 11, 31, 22, 30);

    it('uses the local date, even when it is already tomorrow in UTC', () => {
        expect(today(evening)).toBe('2026-12-31');
    });

    it('reads a date as that day, in any time zone', () => {
        expect(shortDate('2027-02-14')).toBe('Feb 14');
        expect(shortDate('2027-01-01')).toBe('Jan 1');
    });
});
