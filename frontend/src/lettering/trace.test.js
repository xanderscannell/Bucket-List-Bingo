import { expect, test } from 'vitest';
import { traceOutline, traceShading } from './trace.js';

// Two upright bars, like the letters "ll"
const bars = (x, y) => y >= 20 && y < 180 && ((x >= 20 && x < 60) || (x >= 100 && x < 140));
const numbers = (strokes) => strokes.flatMap(({ d }) => d.match(/-?[\d.]+/g).map(Number));

test('each part of a letter gets its own zigzag, which stays inside it', () => {
    const strokes = traceShading('sam', bars, 160, 200);
    expect(strokes.length).toBeGreaterThan(20);
    for (const { d } of strokes) {
        const [x1, , , , x2] = d.match(/-?[\d.]+/g).map(Number);
        const bar = x1 < 80 ? [15, 65] : [95, 145];
        for (const x of [x1, x2]) {
            expect(x).toBeGreaterThan(bar[0]);
            expect(x).toBeLessThan(bar[1]);
        }
    }
});

test('the outline follows the edge', () => {
    const all = numbers(traceOutline('sam', bars, 160, 200));
    expect(Math.min(...all)).toBeGreaterThan(15);
    expect(Math.max(...all)).toBeLessThan(185);
});

test('the same seed draws the same letters', () => {
    expect(traceShading('sam', bars, 160, 200)).toEqual(traceShading('sam', bars, 160, 200));
    expect(traceShading('sam', bars, 160, 200)).not.toEqual(traceShading('kim', bars, 160, 200));
});
