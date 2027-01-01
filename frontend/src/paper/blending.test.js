import { expect, test } from 'vitest';
import { isSlow } from './blending.js';

test('a switch is slow below 45 frames a second', () => {
    expect(isSlow(23, 380)).toBe(false); // 60
    expect(isSlow(68, 380)).toBe(false); // 180
    expect(isSlow(10, 400)).toBe(true); // 25
});

test('a switch that was cut short does not count', () => {
    expect(isSlow(1, 90)).toBe(false);
});
