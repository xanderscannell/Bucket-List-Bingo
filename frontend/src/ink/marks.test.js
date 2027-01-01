import { expect, test } from 'vitest';
import { flatten, goAround, grid, pace, ring, scratch, scribble, tally } from './marks.js';

test('a mark is the same every time for one seed, and different for another', () => {
    expect(scribble('sam-3', 100, 100)).toEqual(scribble('sam-3', 100, 100));
    expect(scribble('sam-3', 100, 100)).not.toEqual(scribble('sam-4', 100, 100));
});

test('marks never contain broken coordinates', () => {
    for (let seed = 0; seed < 200; seed++) {
        const strokes = [
            ...scribble(seed, 100, 130),
            ...scratch(seed, 100, 130),
            ...ring(seed, [50, 65], [450, 585], 40, 50),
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

const words = [{ x: 20, y: 40, w: 60, h: 12 }, { x: 35, y: 54, w: 30, h: 12 }];
const isInWords = ([x, y]) => words.some(box => x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h);

test('coloring in goes around the words', () => {
    for (let seed = 0; seed < 100; seed++) {
        for (const draw of [scribble, scratch]) {
            const strokes = draw(seed, 100, 100, words);
            expect(strokes.length).toBeGreaterThan(20);
            for (const { d } of strokes) {
                const [x1, y1, , , x2, y2] = d.match(/-?[\d.]+/g).map(Number);
                for (let t = 0; t <= 1; t += 0.1) {
                    expect(isInWords([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t])).toBe(false);
                }
            }
        }
    }
});

test('a line with nothing in its way stays whole, and one inside a word goes', () => {
    const random = { between: () => 0 };
    expect(goAround([0, 0], [100, 0], words, 1, random)).toEqual([[[0, 0], [100, 0]]]);
    expect(goAround([30, 45], [50, 45], words, 1, random)).toEqual([]);
    expect(goAround([0, 46], [100, 46], words, 1, random)).toEqual([[[0, 46], [19, 46]], [[81, 46], [100, 46]]]);
});

test('the pencil moves at one speed', () => {
    expect(pace([{ d: 'M0 0Q5 0 10 0' }, { d: 'M10 0Q10 -15 10 -30' }])).toEqual([0, 0.25, 1]);
    expect(pace([])).toEqual([0]);
});

test('a flattened mark has all its strokes, in few paths', () => {
    const strokes = scribble('sam', 100, 100);
    const flat = flatten(strokes);
    expect(flat.length).toBeLessThan(strokes.length / 2);
    expect(flat.map(({ d }) => d).join('').match(/M/g)).toHaveLength(strokes.length);
});
