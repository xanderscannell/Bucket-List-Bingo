import { expect, test } from 'vitest';
import { IDEAS, pickIdea } from './ideas.js';
import { listLines, nextEmpty, spread } from './writing.js';

test('finds the next empty square, going round to the start', () => {
    expect(nextEmpty(['', 'a', ''])).toBe(0);
    expect(nextEmpty(['', 'a', ''], 0)).toBe(2);
    expect(nextEmpty(['', 'a', 'b'], 1)).toBe(0);
    expect(nextEmpty(['', 'a', 'b'], 0)).toBe(null);
    expect(nextEmpty(['a', ' ', 'b'], 0)).toBe(1);
    expect(nextEmpty(['a', 'b'])).toBe(null);
});

test('reads pasted lists', () => {
    expect(listLines('- Swim\r\n2. Run a 5k\n\n* [x] Bake\n[ ] Sew\n30 days of yoga')).toEqual(
        ['Swim', 'Run a 5k', 'Bake', 'Sew', '30 days of yoga']
    );
});

test('spreads a list over the empty squares and keeps what was written', () => {
    expect(spread(['', 'keep', '', ''], 0, ['a', 'b'], 200)).toEqual(['a', 'keep', 'b', '']);
    expect(spread(['', 'keep', ''], 2, ['a', 'b', 'c'], 200)).toEqual(['b', 'keep', 'a']);
    expect(spread([''], 0, ['abcdef'], 3)).toEqual(['abc']);
});

test('ideas are different, and never already on the card', () => {
    expect(new Set(IDEAS).size).toBe(IDEAS.length);
    expect(pickIdea(IDEAS.slice(1))).toBe(IDEAS[0]);
    expect(pickIdea(IDEAS)).toBe(undefined);
});
