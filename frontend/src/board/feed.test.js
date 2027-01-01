import { expect, test } from 'vitest';
import { feedOf } from './feed.js';

const items = Array.from({ length: 24 }, (_, i) => `Goal ${i}`);
const card = (userId, cellDetails, more) => (
    { userId, year: 2027, items, markedCells: Object.keys(cellDetails).map(Number), cellDetails, randomized: true, ...more }
);

test('the newest comes first, whoever did it', () => {
    const feed = feedOf([
        card('sam', { 3: { date: '2027-02-01', notes: 'Fun' }, 8: { date: '2027-06-01' } }),
        card('mum', { 5: { date: '2027-04-01', photos: ['/p'] } })
    ]);
    expect(feed.map(entry => entry.id)).toEqual(['sam-2027-8', 'mum-2027-5', 'sam-2027-3']);
    expect(feed[2]).toMatchObject({ item: 'Goal 3', notes: 'Fun', photos: [] });
});

test('knows which square made the bingo', () => {
    const row = Object.fromEntries([4, 0, 2, 1, 3].map((index, i) => [index, { date: `2027-0${i + 1}-01` }]));
    const bingos = feedOf([card('sam', row)]).filter(entry => entry.bingos > 0);
    expect(bingos.map(entry => entry.index)).toEqual([3]);
});

test('leaves out squares without a date, and cards not in play', () => {
    expect(feedOf([
        card('sam', { 1: { date: null } }),
        card('mum', { 1: { date: '2027-01-01' } }, { randomized: false })
    ])).toEqual([]);
});
