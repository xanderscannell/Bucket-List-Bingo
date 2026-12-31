import { seededRandom } from './random.js';

const SIZE = 256;

// Averages each pixel with its neighbours, wrapping at the edges so it tiles
function soften(pixels) {
    return pixels.map((_, i) => {
        const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                sum += pixels[((y + dy + SIZE) % SIZE) * SIZE + ((x + dx + SIZE) % SIZE)];
            }
        }
        return sum / 9;
    });
}

// The surface as a mask. Paper lower than `low` only catches `least` of the pencil.
function toMask(surface, low, least) {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d');
    const image = context.createImageData(SIZE, SIZE);
    surface.forEach((height, i) => {
        const caught = Math.min(1, Math.max(least, (height - low) / 0.16));
        image.data[i * 4 + 3] = caught * 255;
    });
    context.putImageData(image, 0, 0);

    return `url(${canvas.toDataURL()})`;
}

// Makes the paper's surface once, as masks that every pencil mark shares
export function preparePaper(root = document.documentElement) {
    const { random } = seededRandom('paper');
    const surface = soften(Float32Array.from({ length: SIZE * SIZE }, random));

    root.style.setProperty('--tooth', toMask(surface, 0.36, 0.12));
    root.style.setProperty('--tooth-firm', toMask(surface, 0.28, 0.5));
    root.style.setProperty('--tooth-size', `${SIZE / Math.min(2, window.devicePixelRatio || 1)}px`);
}
