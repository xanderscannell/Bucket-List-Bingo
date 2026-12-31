import { expect, test } from 'vitest';
import { grid, ring, scratch, scribble, tally } from './marks.js';

test('a mark is the same every time for one seed, and different for another', () => {
    expect(scribble('sam-3', 100, 100)).toEqual(scribble('sam-3', 100, 100));
    expect(scribble('sam-3', 100, 100)).not.toEqual(scribble('sam-4', 100, 100));
});

test('marks never contain broken coordinates', () => {
    for (let seed = 0; seed < 200; seed++) {
        const strokes = [
            ...scribble(seed, 100, 130),
            ...scratch(seed, 100, 130),
            ...ring(seed, [50, 65], [450, 585], 40),
            ...tally(seed, 24, 40).strokes,
            ...grid(seed, 5, 5, 100, 130)
        ];
        for (const { d, width, opacity } of strokes) {
            expect(d).not.toMatch(/NaN|Infinity|undefined/);
            expect(width).toBeGreaterThan(0);
            expect(opacity).toBeGreaterThan(0);
        }
    }
});

test('a scribble stays close to its square', () => {
    for (let seed = 0; seed < 200; seed++) {
        const numbers = scribble(seed, 100, 100).flatMap(({ d }) => d.match(/-?[\d.]+/g).map(Number));
        expect(Math.min(...numbers)).toBeGreaterThan(-12);
        expect(Math.max(...numbers)).toBeLessThan(112);
    }
});

test('a tally has one stroke for each thing counted', () => {
    expect(tally('sam', 0, 40).strokes).toHaveLength(0);
    expect(tally('sam', 13, 40).strokes).toHaveLength(13);
});
