// The card is a 5x5 grid of positions 0-24. Position 12 is the free space, so
// the 24 items (and markedCells, cellDetails) use item indexes 0-23 instead.
export const ITEM_COUNT = 24;
export const FREE_POSITION = 12;
export const POSITIONS = Array.from({ length: 25 }, (_, i) => i);

export const toItemIndex = (position) => (position < FREE_POSITION ? position : position - 1);
export const toPosition = (itemIndex) => (itemIndex < FREE_POSITION ? itemIndex : itemIndex + 1);

const FIVE = [0, 1, 2, 3, 4];
const LINES = [
    ...FIVE.map(row => FIVE.map(col => row * 5 + col)),
    ...FIVE.map(col => FIVE.map(row => row * 5 + col)),
    FIVE.map(i => i * 6),
    FIVE.map(i => (i + 1) * 4)
];

export function completedLines(markedCells) {
    const isMarked = (position) => position === FREE_POSITION || markedCells.includes(toItemIndex(position));
    return LINES.filter(line => line.every(isMarked));
}

export const countBingos = (markedCells) => completedLines(markedCells).length;

export const bingoPositions = (markedCells) => new Set(completedLines(markedCells).flat());

export const hasPhotos = (details) => Boolean(details?.photos?.length);

// The finished squares in the order they were done. Those without a date come
// first: they are from before dates were kept.
export function doneInOrder({ markedCells, cellDetails }) {
    const dateOf = (index) => cellDetails[index]?.date ?? '';
    return markedCells.toSorted((a, b) => dateOf(a).localeCompare(dateOf(b)));
}

// How many bingos the card had after each of those squares
export function bingoHistory(card) {
    const inOrder = doneInOrder(card);
    return inOrder.map((_, i) => countBingos(inOrder.slice(0, i + 1)));
}
