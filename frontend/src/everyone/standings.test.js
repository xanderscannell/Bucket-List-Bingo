import { describe, expect, it } from 'vitest';
import { bingoHistory } from '../bingo.js';
import { run } from '../ink/marks.js';
import { latestItem, leadingColors, standings } from './standings.js';

const card = (userName, color, markedCells, more) => (
    { userId: userName, userName, color, markedCells, cellDetails: {}, randomized: true, ...more }
);
const ROW = [0, 1, 2, 3, 4];
const names = (rows) => rows.map(row => row.name);

describe('standings', () => {
    it('ranks by squares, then bingos, then name', () => {
        const rows = standings([
            card('Theo', 'cobalt', []), card('Zoe', 'grass', ROW), card('Priya', 'violet', [0, 1, 2, 3, 9]),
            card('Mum', 'tomato', [...ROW, 9]), card('Ann', 'grass', ROW)
        ]);
        expect(names(rows)).toEqual(['Mum', 'Ann', 'Zoe', 'Priya', 'Theo']);
    });

    it('puts unfinished and missing cards last', () => {
        const users = [{ id: 'New', name: 'New', color: 'violet' }, { id: 'Sam', name: 'Sam', color: 'tomato' }];
        const rows = standings([card('Ann', 'grass', [], { randomized: false }), card('Sam', 'tomato', [])], users);
        expect(rows.map(row => [row.name, row.stage])).toEqual([['Sam', 'play'], ['Ann', 'writing'], ['New', 'none']]);
    });

    it('gives the desk to the leaders', () => {
        expect(leadingColors(standings([card('A', 'grass', [1]), card('B', 'tomato', [])]))).toEqual(['grass']);
        expect(leadingColors(standings([card('A', 'grass', [1]), card('B', 'tomato', [2])]))).toEqual(['grass', 'tomato']);
        expect(leadingColors(standings([card('A', 'grass', []), card('B', 'tomato', [])]))).toEqual([]);
        expect(leadingColors([])).toEqual([]);
    });

    it('finds what was done last', () => {
        const items = ['a', 'b', 'c'];
        expect(latestItem({ items, cellDetails: { 0: { date: '2027-03-01' }, 2: { date: '2027-05-01' }, 1: { date: null } } })).toBe('c');
        expect(latestItem({ items, cellDetails: {} })).toBe(null);
    });
});

describe('the line of a player', () => {
    const cellDetails = { 4: { date: '2027-01-01' }, 9: { date: '2027-06-01' } };

    it('has a bingo at the square that made it', () => {
        expect(bingoHistory({ markedCells: [9, ...ROW], cellDetails })).toEqual([0, 0, 0, 0, 1, 1]);
    });

    it('ends one step further for each square, with a longer way round for a bingo', () => {
        const plain = run('seed', [0, 0, 0], 10, 40);
        const loop = run('seed', [0, 0, 1], 10, 40);
        expect(plain.points.at(-1)[0]).toBe(30);
        expect(loop.points.at(-1)[0]).toBeCloseTo(30);
        expect(loop.strokes.length).toBeGreaterThan(plain.strokes.length);
        expect(loop.ends).toEqual([0, 4, 8, loop.strokes.length]);
        expect(run('seed', [], 10, 40).strokes).toEqual([]);
    });
});
