import { describe, expect, it } from 'vitest';
import { bingoPositions, countBingos, toItemIndex } from './bingo.js';
import { timeAgo, today } from './utils.js';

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
        expect([...bingoPositions(items(10, 11, 13, 14))].sort()).toEqual([10, 11, 12, 13, 14]);
        expect(countBingos(items(0, 6, 18, 24))).toBe(1);
        expect(countBingos(items(4, 8, 16, 20))).toBe(1);
    });
});

describe('dates', () => {
    const evening = new Date(2026, 11, 31, 22, 30);

    it('uses the local date, even when it is already tomorrow in UTC', () => {
        expect(today(evening)).toBe('2026-12-31');
        expect(timeAgo(today(evening), evening)).toBe('Today');
    });

    it('describes older dates', () => {
        expect(timeAgo('2026-12-30', evening)).toBe('Yesterday');
        expect(timeAgo('2026-12-26', evening)).toBe('5 days ago');
        expect(timeAgo('2026-12-20', evening)).toBe('1 week ago');
        expect(timeAgo('2026-12-10', evening)).toBe('3 weeks ago');
        expect(timeAgo('2026-10-01', evening)).toBe('Oct 1, 2026');
        expect(timeAgo('2027-01-01', evening)).toBe('Jan 1, 2027');
    });
});
