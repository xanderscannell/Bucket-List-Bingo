import { bingoHistory, doneInOrder } from '../bingo.js';

// Everything that was done in these cards, the newest first. Each is
// { id, card, index, item, date, notes, photos, bingos }, where bingos is how many
// that square made. Squares without a date aren't in it.
export function feedOf(cards) {
    return cards.filter(card => card.randomized).flatMap(card => {
        const history = bingoHistory(card);
        return doneInOrder(card).map((index, i) => ({
            id: `${card.userId}-${card.year}-${index}`,
            card,
            index,
            item: card.items[index],
            date: card.cellDetails[index]?.date,
            notes: card.cellDetails[index]?.notes ?? '',
            photos: card.cellDetails[index]?.photos ?? [],
            bingos: history[i] - (history[i - 1] ?? 0)
        }));
    }).filter(entry => entry.date).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}
