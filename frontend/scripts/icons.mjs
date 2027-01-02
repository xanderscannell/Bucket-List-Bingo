// Draws the app icons in public/ with the app's own pencil marks.
// Usage, in frontend/: npm install --no-save playwright && node scripts/icons.mjs
import { chromium } from 'playwright';
import { grid, smallCard } from '../src/ink/marks.js';
import { PENCILS } from '../src/pencils.js';

const WHOLE = '0 0 512 512';
const CLOSE = '84 84 344 344'; // for a browser tab, which is too small for the desk around the card
const FILES = {
    'icon-192.png': { size: 192, view: WHOLE },
    'icon-512.png': { size: 512, view: WHOLE },
    'apple-touch-icon.png': { size: 180, view: WHOLE },
    'favicon.png': { size: 64, view: CLOSE }
};
const SQUARES = { 0: 'tomato', 2: 'bubblegum', 6: 'marigold', 12: 'grass' }; // positions on a 5x5 card, of which 3x3 is shown

const draw = (strokes, color, thicker = 1) => strokes.map(({ d, width, opacity }) => (
    `<path d="${d}" stroke="${color}" stroke-width="${width * thicker}" opacity="${opacity}"/>`
)).join('');

// Android may crop the icon to a circle of 80% of its width, so the card stays inside that
const drawing = (view) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">
    <rect width="512" height="512" fill="${PENCILS.cobalt.color}"/>
    <g transform="translate(256 256) rotate(-5) scale(1.78) translate(-75 -75)" fill="none" stroke-linecap="round">
        <rect x="-7" y="-4" width="164" height="164" rx="5" fill="#000" opacity="0.22"/>
        <rect x="-7" y="-7" width="164" height="164" rx="5" fill="#f4f6f3"/>
        ${Object.entries(SQUARES).map(([position, name]) => draw(smallCard('icon', [Number(position)]), PENCILS[name].color)).join('')}
        ${draw(grid('icon', 3, 3, 50, 50), '#2a2c31', 1.7)}
    </g>
</svg>`;

const browser = await chromium.launch();
for (const [file, { size, view }] of Object.entries(FILES)) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body { margin: 0 } svg { display: block; width: ${size}px }</style>${drawing(view)}`);
    await page.screenshot({ path: `public/${file}` });
}
await browser.close();
