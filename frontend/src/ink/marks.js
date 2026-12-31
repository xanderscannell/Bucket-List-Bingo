import { seededRandom } from './random.js';

// Every mark is a list of short strokes in drawing order: { d, width, opacity }.
// Drawing a mark means showing its strokes one after another, a few per frame.

const round = (n) => Math.round(n * 10) / 10;
const point = ([x, y]) => `${round(x)} ${round(y)}`;

// A single stroke that bows slightly, as a wrist does
function stroke(from, to, bow, width, opacity = 1) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy) || 1;
    const middle = [(from[0] + to[0]) / 2 - (dy / length) * bow, (from[1] + to[1]) / 2 + (dx / length) * bow];
    return { d: `M${point(from)}Q${point(middle)} ${point(to)}`, width: round(width), opacity: Math.min(1, Math.round(opacity * 100) / 100) };
}

// Where a line crosses a w x h box, or null. The line passes `offset` from the
// centre of the box and runs at `angle`.
function crossBox(w, h, angle, offset) {
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    const [px, py] = [w / 2 - uy * offset, h / 2 + ux * offset];
    const xs = [-px / ux, (w - px) / ux].sort((a, b) => a - b);
    const ys = [-py / uy, (h - py) / uy].sort((a, b) => a - b);
    const start = Math.max(xs[0], ys[0]);
    const end = Math.min(xs[1], ys[1]);
    return end > start ? [[px + ux * start, py + uy * start], [px + ux * end, py + uy * end]] : null;
}

function hatch({ between }, w, h, { angle, gap, width, opacity, reach }) {
    const strokes = [];
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    const extent = Math.hypot(w, h) / 2;
    let pen = null;

    for (let offset = -extent; offset < extent; offset += gap * between(0.7, 1.3)) {
        const crossing = crossBox(w, h, angle + between(-0.05, 0.05), offset);
        if (!crossing) continue;

        // Go there and back without lifting the pencil, missing the edge a little each time
        const [from, to] = strokes.length % 2 ? crossing.toReversed() : crossing;
        const direction = strokes.length % 2 ? -1 : 1;
        const miss = between(...reach) * direction;
        const end = [to[0] + ux * miss, to[1] + uy * miss];
        strokes.push(stroke(pen ?? from, end, between(-2.5, 2.5), width * between(0.8, 1.2), opacity * between(0.75, 1.1)));
        pen = end;
    }
    return strokes;
}

// Colours in a w x h box: once lightly all over, then harder across part of it
export function scribble(seed, w, h) {
    const random = seededRandom(seed);
    const angle = random.between(-1.0, -0.55);
    return [
        ...hatch(random, w, h, { angle, gap: 5.4, width: 5.2, opacity: 0.55, reach: [-4, 4] }),
        ...hatch(random, w, h, { angle: angle + random.between(0.2, 0.4), gap: 11, width: 4, opacity: 0.5, reach: [-14, 1] })
    ];
}

// Scratches a w x h box off a coating: thinner and sharper than a pencil, and the
// same everywhere, because it either comes off or it doesn't
export function scratch(seed, w, h) {
    const random = seededRandom(seed);
    const angle = random.between(-1.0, -0.55);
    return [
        ...hatch(random, w, h, { angle, gap: 5.2, width: 2.7, opacity: 1, reach: [-6, 4] }),
        ...hatch(random, w, h, { angle: angle + random.between(0.25, 0.5), gap: 13, width: 1.8, opacity: 1, reach: [-22, 3] })
    ];
}

// Rings everything between two points, overlapping where the ends meet
export function ring(seed, from, to, radius) {
    const { between } = seededRandom(seed);
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const half = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2 + Math.min(radius, 50);
    const centre = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const steps = 44;
    const turns = between(1.08, 1.16);
    const start = between(3.5, 4.1);
    const drift = between(4, 8);
    const phase = between(0, 6);

    const points = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const a = start + t * turns * Math.PI * 2;
        // A squashed circle with fuller corners, spiralling out a little
        const full = (n) => Math.sign(n) * Math.abs(n) ** 0.55;
        const wobble = Math.sin(a * 2 + phase) * 2 + t * drift - drift / 2;
        const x = full(Math.cos(a)) * (half + wobble);
        const y = full(Math.sin(a)) * (radius + wobble);
        return [
            centre[0] + x * Math.cos(angle) - y * Math.sin(angle),
            centre[1] + x * Math.sin(angle) + y * Math.cos(angle)
        ];
    });
    return points.slice(1).map((to, i) => {
        const t = i / steps;
        const pressure = Math.min(1, 0.45 + t * 5, 0.35 + (1 - t) * 6);
        return stroke(points[i], to, 0, 6 * pressure);
    });
}

// Counting strokes in fives. Returns the strokes and how wide they came out.
export function tally(seed, count, h) {
    const { between } = seededRandom(seed);
    const strokes = [];
    let x = 4;
    for (let i = 1; i <= count; i++) {
        if (i % 5 === 0) {
            strokes.push(stroke([x - 35, h * between(0.68, 0.8)], [x - 1, h * between(0.16, 0.3)], between(-2, 2), 3.4));
            x += 9;
        } else {
            strokes.push(stroke([x + between(0, 3), h * between(0.06, 0.14)], [x + between(-2, 1), h * between(0.86, 0.96)], between(-1.5, 1.5), 3.4));
            x += 8;
        }
    }
    return { strokes, width: x + 4 };
}

// Lines for a grid, ruled by hand: nearly straight, running past the corners
export function grid(seed, columns, rows, cellWidth, cellHeight) {
    const { between } = seededRandom(seed);
    const [w, h] = [columns * cellWidth, rows * cellHeight];
    const past = () => between(1, 7);
    const off = () => between(-1.2, 1.2);
    const strokes = [];
    for (let row = 0; row <= rows; row++) {
        const y = row * cellHeight;
        strokes.push(stroke([-past(), y + off()], [w + past(), y + off()], off(), between(1.8, 2.6)));
    }
    for (let column = 0; column <= columns; column++) {
        const x = column * cellWidth;
        strokes.push(stroke([x + off(), -past()], [x + off(), h + past()], off(), between(1.8, 2.6)));
    }
    return strokes;
}
