import { expect, test } from 'vitest';
import { oneAtATime } from './oneAtATime.js';

test('runs again after a run that had nothing to do', async () => {
    const todo = [];
    const done = [];
    const save = oneAtATime(async () => {
        while (todo.length) done.push(await todo.shift());
        return true;
    });
    expect(await save()).toBe(true);
    todo.push('a');
    expect(await save()).toBe(true);
    expect(done).toEqual(['a']);
});

test('calls made during a run share it', async () => {
    let runs = 0;
    const save = oneAtATime(async () => { runs++; await null; });
    await Promise.all([save(), save()]);
    expect(runs).toBe(1);
    await save();
    expect(runs).toBe(2);
});
