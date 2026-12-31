// The cut-up squares as loose pieces of paper. Places are measured in squares
// from the top left of the card, so they hold for any size of card.

const REACH = 1.05; // how far around the finger pieces get pushed
const LAST = 4; // the furthest place still on the card

const between = (low, high) => low + Math.random() * (high - low);

export function home(position) {
    return { x: position % 5, y: Math.floor(position / 5), r: 0 };
}

export function pilePlace() {
    return { x: 2 + between(-1.25, 1.25), y: 2 + between(-1.15, 1.15), r: between(-65, 65) };
}

// Pushes the pieces near (x, y), moving by (dx, dy)
export function push(pieces, x, y, dx, dy) {
    for (const piece of pieces) {
        const [ox, oy] = [piece.x + 0.5 - x, piece.y + 0.5 - y];
        const force = 1 - Math.hypot(ox, oy) / REACH;
        if (force <= 0) continue;
        piece.vx += dx * force * 0.45;
        piece.vy += dy * force * 0.45;
        // Pushed off centre, a piece turns
        piece.vr += (ox * dy - oy * dx) * force * 45;
    }
}

// Moves the pieces on by `frames` 60ths of a second. Returns whether any still moves.
export function slide(pieces, frames) {
    let moving = false;
    const friction = 0.88 ** frames;
    for (const piece of pieces) {
        piece.x += piece.vx * frames;
        piece.y += piece.vy * frames;
        piece.r += piece.vr * frames;
        for (const [at, speed] of [['x', 'vx'], ['y', 'vy']]) {
            if (piece[at] < 0 || piece[at] > LAST) {
                piece[at] = Math.min(LAST, Math.max(0, piece[at]));
                piece[speed] *= -0.4;
            }
        }
        piece.vx *= friction;
        piece.vy *= friction;
        piece.vr *= friction;
        moving ||= Math.abs(piece.vx) + Math.abs(piece.vy) > 0.001 || Math.abs(piece.vr) > 0.05;
    }
    return moving;
}

// Which piece goes where: for each new item, a piece that has its text
export function matchPieces(oldItems, newItems) {
    const left = oldItems.map((_, piece) => piece);
    return newItems.map(text => left.splice(left.findIndex(piece => oldItems[piece] === text), 1)[0]);
}
