import { seededRandom } from '../ink/random.js';

const SIZE = 512;

// The sparkle in the foil: a tile of dull flecks and bright ones
export function prepareGlitter(root = document.documentElement) {
    const { random, between } = seededRandom('glitter');
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d');

    // Flecks that cross an edge are drawn on both sides, so that the tile repeats
    function fleck(x, y, size, color) {
        context.fillStyle = color;
        for (const dx of [0, -SIZE]) {
            for (const dy of [0, -SIZE]) context.fillRect(x + dx, y + dy, size, size);
        }
    }
    for (let i = 0; i < 9000; i++) {
        fleck(random() * SIZE, random() * SIZE, between(1.5, 3.5), `rgb(30 0 60 / ${between(0.04, 0.2)})`);
    }
    for (let i = 0; i < 5000; i++) {
        fleck(random() * SIZE, random() * SIZE, between(1.5, 4), `rgb(255 255 255 / ${between(0.4, 0.95)})`);
    }
    root.style.setProperty('--glitter', `url(${canvas.toDataURL()})`);
}
