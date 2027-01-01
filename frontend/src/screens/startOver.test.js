import { expect, test } from 'vitest';
import { lossesOf } from './startOver.js';

const items = Array.from({ length: 24 }, (_, i) => `Goal ${i}`);

test('says what is lost', () => {
    const card = { items, markedCells: [1, 2], cellDetails: { 1: { notes: 'Fun', photos: ['/a', '/b'] }, 2: { notes: '' } } };
    expect(lossesOf(card)).toBe('2 finished squares, 1 story and 2 photos');
    expect(lossesOf(card, true)).toBe('all 24 goals, 2 finished squares, 1 story and 2 photos');
});

test('leaves out what there isn’t', () => {
    expect(lossesOf({ items, markedCells: [1], cellDetails: {} })).toBe('1 finished square');
    expect(lossesOf({ items: ['Swim', ...Array(23).fill('')], markedCells: [], cellDetails: {} }, true)).toBe('1 goal');
});
