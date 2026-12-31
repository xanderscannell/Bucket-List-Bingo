import './inks.css';

// Everything on the paper is in one of two inks, in both looks:
//
//             print                       hand
//   paper     black                       the player's pencil
//   scratch   the white printed on it     the foil underneath
//
// Print is what came on the sheet. Hand is what a person made. This list decides
// which is which: change a word here and that part changes in both looks.
export const INK = {
    title: 'print', //   Sam's 2027
    words: 'print', //   what is written in the squares
    tally: 'print', //   the count beside the title
    grid: 'print', //    the lines of the card
    shading: 'hand', //  a finished square
    ring: 'hand' //      around a bingo
};

// The class that gives text its ink
export const inkClass = (part) => `ink-${INK[part]}`;
