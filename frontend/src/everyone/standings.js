import { countBingos } from '../bingo.js';

// Everyone in order: most squares first, then most bingos. After them come the
// players whose card isn't in play yet, and those in `users` without one.
// Each is { id, name, color, card, stage, done, bingos }.
export function standings(cards, users = []) {
    const rows = cards.map(card => ({
        id: card.userId,
        name: card.userName,
        color: card.color,
        card,
        stage: card.randomized ? 'play' : 'writing',
        done: card.randomized ? card.markedCells.length : 0,
        bingos: card.randomized ? countBingos(card.markedCells) : 0
    }));
    const hasCard = new Set(rows.map(row => row.id));
    for (const { id, name, color } of users) {
        if (!hasCard.has(id)) rows.push({ id, name, color, card: null, stage: 'none', done: 0, bingos: 0 });
    }
    const stages = ['play', 'writing', 'none'];
    return rows.sort((a, b) => (
        stages.indexOf(a.stage) - stages.indexOf(b.stage)
        || b.done - a.done || b.bingos - a.bingos || a.name.localeCompare(b.name)
    ));
}

// The colors of whoever is first. More than one if they are level, and none
// before anyone has done anything.
export function leadingColors(rows) {
    const first = rows[0];
    if (!first?.done) return [];
    const level = rows.filter(row => row.done === first.done && row.bingos === first.bingos);
    return [...new Set(level.map(row => row.color))];
}

// The item that was done last, or null if no square has a date
export function latestItem({ items, cellDetails }) {
    const dated = Object.entries(cellDetails).filter(([, details]) => details.date);
    if (dated.length === 0) return null;
    return items[dated.reduce((a, b) => (b[1].date > a[1].date ? b : a))[0]];
}
