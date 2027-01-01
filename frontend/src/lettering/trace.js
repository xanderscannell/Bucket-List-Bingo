import { seededRandom } from '../ink/random.js';

// Draws letters the way you'd fill in bubble letters: a pen outline, then one
// zigzag bouncing from edge to edge down every part of the letter.
//
// Works on a picture of the word: `inside(x, y)` says whether a pixel is in a
// letter. All sizes are in those pixels, for letters 200 high.

const GAP = 8; // between the lines of the zigzag
const SLANT = -0.36; // radians; a right hand leans this way
const LINE = 5;

const round = (n) => Math.round(n * 10) / 10;

// The parts of a slanted line that are inside a letter, as [from, to] along it.
// The line starts from `origin` and runs both ways, as far as the picture goes.
function crossings(inside, origin, u, width, height) {
    const runs = [];
    let start = null;
    const xs = [-origin[0] / u[0], (width - origin[0]) / u[0]];
    const ys = [-origin[1] / u[1], (height - origin[1]) / u[1]];
    const first = Math.max(Math.min(...xs), Math.min(...ys));
    const last = Math.min(Math.max(...xs), Math.max(...ys));
    for (let t = first; t <= last; t += 1.5) {
        const isIn = inside(origin[0] + u[0] * t, origin[1] + u[1] * t);
        if (isIn && start === null) start = t;
        if (!isIn && start !== null) {
            if (t - start > 5) runs.push([start, t]);
            start = null;
        }
    }
    return runs;
}

// The zigzags. Lines that cross the same part of a letter are joined up, end to
// opposite end, without lifting the pencil.
export function traceShading(seed, inside, width, height) {
    const { between, random } = seededRandom(seed);
    const u = [Math.cos(SLANT), Math.sin(SLANT)];
    const v = [-u[1], u[0]];
    // The corners of the picture that the first and last line go through
    const [top, bottom] = [0, width * v[0] + height * v[1]];
    const strokes = [];
    let open = []; // zigzags still going: { run, end, side }

    for (let offset = top; offset < bottom; offset += GAP * between(0.75, 1.3)) {
        const origin = [v[0] * offset, v[1] * offset];
        const next = [];
        for (const run of crossings(inside, origin, u, width, height)) {
            // The zigzag this one goes on from: the one it overlaps most
            let best = null;
            for (const zigzag of open) {
                const overlap = Math.min(run[1], zigzag.run[1]) - Math.max(run[0], zigzag.run[0]);
                if (!zigzag.taken && overlap > 4 && overlap > (best?.overlap ?? 0)) best = { zigzag, overlap };
            }
            const side = best ? 1 - best.zigzag.side : Math.round(random());
            const t = run[side] + (side ? -1 : 1) * between(-1, 4);
            const end = [origin[0] + u[0] * t, origin[1] + u[1] * t];
            if (best) {
                best.zigzag.taken = true;
                const from = best.zigzag.end;
                const bow = between(-2, 2);
                const middle = [(from[0] + end[0]) / 2 + v[0] * bow, (from[1] + end[1]) / 2 + v[1] * bow];
                strokes.push({
                    d: `M${from.map(round).join(' ')}Q${middle.map(round).join(' ')} ${end.map(round).join(' ')}`,
                    width: round(LINE * between(0.6, 1.25)),
                    opacity: 1
                });
            }
            next.push({ run, end, side });
        }
        open = next;
    }
    return strokes;
}

// Follows the edge of every shape, and every hole. Returns closed loops of points.
function edges(inside, width, height) {
    // Look at every pixel once, with an empty border around the picture
    const wide = width + 2;
    const filled = new Uint8Array(wide * (height + 2));
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) if (inside(x, y)) filled[(y + 1) * wide + x + 1] = 1;
    }
    // Each piece of edge between two pixels, by where it starts, letter on its right
    const starts = new Map();
    const add = (x1, y1, x2, y2) => {
        const key = y1 * (width + 1) + x1;
        starts.set(key, [...(starts.get(key) ?? []), [x2, y2]]);
    };
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const at = (y + 1) * wide + x + 1;
            if (!filled[at]) continue;
            if (!filled[at - wide]) add(x, y, x + 1, y);
            if (!filled[at + 1]) add(x + 1, y, x + 1, y + 1);
            if (!filled[at + wide]) add(x + 1, y + 1, x, y + 1);
            if (!filled[at - 1]) add(x, y + 1, x, y);
        }
    }
    const loops = [];
    for (const first of starts.keys()) {
        while (starts.get(first)?.length) {
            const loop = [];
            let key = first;
            while (starts.get(key)?.length) {
                const point = starts.get(key).pop();
                loop.push(point);
                key = point[1] * (width + 1) + point[0];
            }
            loops.push(loop);
        }
    }
    return loops;
}

// The outline, a little unsteady, in strokes of a few centimetres
export function traceOutline(seed, inside, width, height) {
    const { between } = seededRandom(`${seed}-outline`);
    const strokes = [];
    for (const loop of edges(inside, width, height)) {
        if (loop.length < 24) continue;
        // Average away the pixel steps, and keep a point every so often
        const step = 7;
        const count = Math.max(4, Math.round(loop.length / step));
        const points = Array.from({ length: count }, (_, i) => {
            const at = Math.round((i / count) * loop.length);
            const sum = [0, 0];
            for (let k = -4; k <= 4; k++) {
                const [x, y] = loop[(at + k + loop.length) % loop.length];
                sum[0] += x;
                sum[1] += y;
            }
            return [sum[0] / 9 + between(-1.1, 1.1), sum[1] / 9 + between(-1.1, 1.1)];
        });
        const middle = (i) => {
            const [a, b] = [points[i % count], points[(i + 1) % count]];
            return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        };
        const each = 6;
        for (let i = 0; i < count; i += each) {
            let d = `M${middle(i).map(round).join(' ')}`;
            for (let k = i + 1; k <= Math.min(count, i + each); k++) {
                d += `Q${points[k % count].map(round).join(' ')} ${middle(k).map(round).join(' ')}`;
            }
            strokes.push({ d, width: round(LINE * between(1.1, 1.45)), opacity: 1 });
        }
    }
    return strokes;
}
