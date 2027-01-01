import { seededRandom } from './random.js';

// Every mark is a list of short strokes in drawing order: { d, width, opacity }.
// Drawing a mark means showing its strokes one after another.

const round = (n) => Math.round(n * 10) / 10;
const point = ([x, y]) => `${round(x)} ${round(y)}`;

// When each stroke starts, as a part from 0 to 1 of the time the whole mark takes,
// and at the end a 1. Strokes take turns of the same length, unless the mark says
// when they start with `at`. Any last part of a mark can be drawn on its own.
export function pace(strokes) {
    const first = strokes[0]?.at ?? 0;
    return [...strokes.map(({ at }, i) => (at === undefined ? i / strokes.length : (at - first) / (1 - first))), 1];
}

// Passes of shading, one after another. In each, `at` counts lines. Every line gets
// the same time, also if words split it up, so that the color spreads evenly.
function inTurn(...passes) {
    const lengths = passes.map(pass => Math.floor(pass.at(-1)?.at ?? -1) + 1);
    const total = lengths.reduce((sum, length) => sum + length, 0);
    let before = 0;
    return passes.flatMap((pass, i) => {
        const start = before;
        before += lengths[i];
        return pass.map(stroke => ({ ...stroke, at: (start + stroke.at) / total }));
    });
}

// The same mark in as few paths as possible, for when it is never drawn or rubbed
// out: strokes that are about as wide and as dark become one path.
export function flatten(strokes) {
    const groups = new Map();
    for (const { d, width, opacity } of strokes) {
        const [w, o] = [Math.round(width * 2) / 2, Math.round(opacity * 10) / 10];
        const key = `${w}/${o}`;
        if (!groups.has(key)) groups.set(key, { d: '', width: w, opacity: o });
        groups.get(key).d += d;
    }
    return [...groups.values()];
}

// A single stroke that bows slightly, as a wrist does
function stroke(from, to, bow, width, opacity = 1) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy) || 1;
    const middle = [(from[0] + to[0]) / 2 - (dy / length) * bow, (from[1] + to[1]) / 2 + (dx / length) * bow];
    return { d: `M${point(from)}Q${point(middle)} ${point(to)}`, width: round(width), opacity: Math.min(1, Math.round(opacity * 100) / 100) };
}

// The parts of the line from-to that keep clear of all boxes, as pairs of points.
// A box is { x, y, w, h }. The gaps are uneven, as when coloring around words.
export function goAround(from, to, boxes, clearance, { between }) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy);
    if (boxes.length === 0 || length === 0) return [[from, to]];

    const blocked = [];
    for (const { x, y, w, h } of boxes) {
        let [enter, leave] = [0, 1];
        for (const [start, step, low, high] of [
            [from[0], dx, x - clearance, x + w + clearance],
            [from[1], dy, y - clearance, y + h + clearance]
        ]) {
            if (step === 0) {
                if (start < low || start > high) leave = -1;
                continue;
            }
            const [a, b] = [(low - start) / step, (high - start) / step];
            enter = Math.max(enter, Math.min(a, b));
            leave = Math.min(leave, Math.max(a, b));
        }
        if (leave > enter) blocked.push([enter - between(0, 2.5) / length, leave + between(0, 2.5) / length]);
    }
    blocked.sort((a, b) => a[0] - b[0]);

    const at = (t) => [from[0] + dx * t, from[1] + dy * t];
    const parts = [];
    let clear = 0;
    for (const [enter, leave] of [...blocked, [1, 1]]) {
        // Too short a bit would only be a dot, unless the whole line is that short
        if (enter > clear && ((enter - clear) * length > 3 || blocked.length === 0)) parts.push([at(clear), at(enter)]);
        clear = Math.max(clear, leave);
    }
    return parts;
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

function hatch(random, w, h, boxes, { angle, gap, width, opacity, reach }) {
    const { between } = random;
    const strokes = [];
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    const extent = Math.hypot(w, h) / 2;
    let pen = null;
    let lines = 0;

    for (let offset = -extent; offset < extent; offset += gap * between(0.7, 1.3)) {
        const crossing = crossBox(w, h, angle + between(-0.05, 0.05), offset);
        if (!crossing) continue;

        // Go there and back without lifting the pencil, missing the edge a little each time
        const isBack = lines++ % 2 === 1;
        const [from, to] = isBack ? crossing.toReversed() : crossing;
        const direction = isBack ? -1 : 1;
        const miss = between(...reach) * direction;
        const end = [to[0] + ux * miss, to[1] + uy * miss];
        const [bow, pressure, shade] = [between(-2.5, 2.5), width * between(0.8, 1.2), opacity * between(0.75, 1.1)];
        const parts = goAround(pen ?? from, end, boxes, width / 2 + 0.8, random);
        const length = Math.hypot(end[0] - (pen ?? from)[0], end[1] - (pen ?? from)[1]) || 1;
        for (const [a, b] of parts) {
            const along = Math.hypot(a[0] - (pen ?? from)[0], a[1] - (pen ?? from)[1]) / length;
            strokes.push({ ...stroke(a, b, parts.length > 1 ? 0 : bow, pressure, shade), at: lines - 1 + Math.min(0.99, along) });
        }
        pen = end;
    }
    return strokes;
}

// A faint pass behind the words, only if they leave too little room to color in
function behind(words, seed, w, h, options) {
    const taken = words.reduce((sum, box) => sum + box.w * box.h, 0);
    return taken > w * h * 0.45 ? hatch(seededRandom(`${seed}-behind`), w, h, [], options) : [];
}

// Colours in a w x h box, around the words in it: once lightly all over, then
// harder across part of it
export function scribble(seed, w, h, words = []) {
    const random = seededRandom(seed);
    const angle = random.between(-1.0, -0.55);
    return inTurn(
        behind(words, seed, w, h, { angle, gap: 5.4, width: 5.2, opacity: 0.26, reach: [-4, 4] }),
        hatch(random, w, h, words, { angle, gap: 5.4, width: 5.2, opacity: 0.55, reach: [-4, 4] }),
        hatch(random, w, h, words, { angle: angle + random.between(0.2, 0.4), gap: 11, width: 4, opacity: 0.5, reach: [-14, 1] })
    );
}

// Scratches a w x h box off a coating: thinner and sharper than a pencil, and the
// same everywhere, because it either comes off or it doesn't
export function scratch(seed, w, h, words = []) {
    const random = seededRandom(seed);
    const angle = random.between(-1.0, -0.55);
    return inTurn(
        behind(words, seed, w, h, { angle, gap: 5.2, width: 2.7, opacity: 0.3, reach: [-6, 4] }),
        hatch(random, w, h, words, { angle, gap: 5.2, width: 2.7, opacity: 1, reach: [-6, 4] }),
        hatch(random, w, h, words, { angle: angle + random.between(0.25, 0.5), gap: 13, width: 1.8, opacity: 1, reach: [-22, 3] })
    );
}

// Rings everything between two points, overlapping where the ends meet, and
// lifts the pencil at words in its way. It passes the points by `radius` at the
// sides, and by `end` at the ends.
export function ring(seed, from, to, radius, end, words = []) {
    const random = seededRandom(seed);
    const { between } = random;
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const half = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2 + end;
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
    return points.slice(1).flatMap((to, i) => {
        const t = i / steps;
        const pressure = Math.min(1, 0.45 + t * 5, 0.35 + (1 - t) * 6);
        const parts = goAround(points[i], to, words, 2, random);
        const isWhole = parts.length === 1 && parts[0][0] === points[i];
        // A short bit left between two words looks like a slip of the pencil
        return parts.filter(([a, b]) => isWhole || Math.hypot(b[0] - a[0], b[1] - a[1]) > 9)
            // The pencil goes on at the same speed where it is lifted
            .map(([a, b]) => ({ ...stroke(a, b, 0, 6 * pressure), at: t }));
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

// A line from left to right, one step for every square done, with a loop where a
// bingo was made. `bingos` is the number of them after each square. Returns the
// strokes, the points the pencil passes, and for each number of squares done how
// many strokes that is.
export function run(seed, bingos, step, h) {
    const { between } = seededRandom(seed);
    const phase = between(0, 6);
    const base = h - 9;
    const radius = (h - 16) / 2;
    const height = (x) => base + Math.sin(x / 23 + phase) * 1.6 + Math.sin(x / 9 + phase * 2) * 0.6;
    const points = [[0, height(0)]];
    const ends = [0];
    bingos.forEach((total, i) => {
        const loops = total - (bingos[i - 1] ?? 0);
        const start = i * step;
        for (let part = 1; part <= 4; part++) points.push([start + (part / 4) * step, height(start + (part / 4) * step)]);
        const x = start + step;
        for (let loop = 0; loop < loops; loop++) {
            // Backwards over the line and round again, a bit beside the last one
            const r = radius * between(0.85, 1) - loop * 2;
            const centre = x - loop * r * 0.9;
            for (let part = 1; part <= 18; part++) {
                const a = (part / 18) * Math.PI * 2;
                points.push([centre + Math.sin(a) * r * 0.85 + (part / 18) * (x - centre), height(x) - (1 - Math.cos(a)) * r]);
            }
        }
        ends.push(points.length - 1);
    });
    // At one speed, which the pencil beside it has as well
    const lengths = points.slice(1).map((to, i) => Math.hypot(to[0] - points[i][0], to[1] - points[i][1]));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    let before = 0;
    const strokes = points.slice(1).map((to, i) => {
        const at = before / total;
        before += lengths[i];
        return { ...stroke(points[i], to, 0, between(4.4, 5.6), between(0.85, 1)), at };
    });
    return { strokes, points, ends };
}

// A card seen from far away: its grid, and the finished squares colored in
export function smallCard(seed, positions) {
    return positions.flatMap(position => {
        const random = seededRandom(`${seed}-${position}`);
        const [x, y] = [(position % 5) * 50, Math.floor(position / 5) * 50];
        return hatch(random, 50, 50, [], { angle: random.between(-1, -0.55), gap: 6.5, width: 7, opacity: 0.85, reach: [-4, 2] })
            .map(({ d, ...rest }) => ({ ...rest, d: shift(d, x, y) }));
    });
}

const shift = (d, x, y) => {
    let isX = false;
    return d.replace(/-?[\d.]+/g, n => round(Number(n) + ((isX = !isX) ? x : y)));
};
