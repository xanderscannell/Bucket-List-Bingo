import { expect, test } from 'vitest';
import { matchPieces, pilePlace, push, slide } from './pile.js';

const piece = (place) => ({ x: 2, y: 2, r: 0, vx: 0, vy: 0, vr: 0, ...place });

test('pushing moves the pieces under the finger, and no others', () => {
    const pieces = [piece(), piece({ x: 0, y: 0 })];
    push(pieces, 2.5, 2.5, 0.2, 0);
    slide(pieces, 1);
    expect(pieces[0].x).toBeGreaterThan(2);
    expect(pieces[1]).toEqual(piece({ x: 0, y: 0 }));
});

test('pieces come to rest, and never leave the card', () => {
    const pieces = Array.from({ length: 24 }, () => piece(pilePlace()));
    for (let i = 0; i < 50; i++) {
        push(pieces, 2.5, 2.5, 3, -3);
        slide(pieces, 1);
    }
    let frames = 0;
    while (slide(pieces, 1) && frames < 1000) frames++;
    expect(frames).toBeLessThan(200);
    for (const { x, y } of pieces) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(Math.max(x, y)).toBeLessThanOrEqual(4);
    }
});

test('every piece gets one place, also when two say the same', () => {
    expect(matchPieces(['a', 'b', 'a', 'c'], ['c', 'a', 'a', 'b'])).toEqual([3, 0, 2, 1]);
});
