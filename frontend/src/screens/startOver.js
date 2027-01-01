import { ITEM_COUNT } from '../bingo.js';

const count = (number, thing) => `${number} ${thing}${number === 1 ? '' : 's'}`;

function inWords(parts) {
    const some = parts.filter(Boolean);
    return some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} and ${some.at(-1)}`;
}

// What goes away when a card is reset, in words: "15 finished squares, 6 stories
// and 7 photos". With `goals` also what is written on it, for when it is deleted.
export function lossesOf({ items, markedCells, cellDetails }, goals = false) {
    const details = Object.values(cellDetails);
    const written = items.filter(item => item.trim()).length;
    const stories = details.filter(({ notes }) => notes).length;
    const photos = details.reduce((sum, { photos }) => sum + (photos?.length ?? 0), 0);
    return inWords([
        goals && written > 0 && (written === ITEM_COUNT ? `all ${ITEM_COUNT} goals` : count(written, 'goal')),
        markedCells.length > 0 && count(markedCells.length, 'finished square'),
        stories > 0 && (stories === 1 ? '1 story' : `${stories} stories`),
        photos > 0 && count(photos, 'photo')
    ]);
}
