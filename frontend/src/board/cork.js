import { seededRandom } from '../ink/random.js';

const SIZE = 240;
const COLORS = {
    paper: { base: '#cb9a62', grains: ['#b98449', '#dcb17c', '#a8743c', '#e6c394', '#8f5f2f'] },
    scratch: { base: '#1c1b1f', grains: ['#151417', '#28262c', '#101012', '#34323a', '#3f3c46'] }
};
const made = {};

// A tile of cork: lots of little chips, each pressed flat. They wrap around the
// edges, so that it repeats without a seam.
export function cork(look) {
    if (made[look]) return made[look];
    const { base, grains } = COLORS[look];
    const { random, between } = seededRandom('cork');
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d');
    context.fillStyle = base;
    context.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 620; i++) {
        const [x, y] = [random() * SIZE, random() * SIZE];
        // Few of the dark ones, and those are small
        const grain = Math.floor(random() ** 1.7 * grains.length);
        const long = between(1.5, 6.5) * (grain === grains.length - 1 ? 0.45 : 1);
        const [wide, turn] = [long * between(0.35, 0.8), between(0, Math.PI)];
        context.fillStyle = grains[grain];
        context.globalAlpha = between(0.35, 0.8);
        for (const dx of [-SIZE, 0, SIZE]) {
            for (const dy of [-SIZE, 0, SIZE]) {
                context.beginPath();
                context.ellipse(x + dx, y + dy, long, wide, turn, 0, Math.PI * 2);
                context.fill();
            }
        }
    }
    made[look] = `url(${canvas.toDataURL()})`;
    return made[look];
}
