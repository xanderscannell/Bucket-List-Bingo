import { useEffect, useState } from 'react';
import Mark from '../ink/Mark.jsx';
import { useRedraw } from '../ink/useRedraw.js';
import fontUrl from './shantell-title.woff2';
import styles from './Lettering.module.css';
import { traceOutline, traceShading } from './trace.js';

const SIZE = 200; // pixels per em in the picture that is traced
const PAD = 24;
const SPACING = -0.025; // em
const FONT = `${SIZE}px "Shantell Title"`;

// The title's lettering as one plain font, because a canvas can't set the axes
let font = null;
function loadFont() {
    font ??= new FontFace('Shantell Title', `url(${fontUrl})`).load().then(face => document.fonts.add(face));
    return font;
}

const traced = new Map(); // words traced before, by seed and word

// Traces a word before it is shown, so that it is there at once
export const prepareWord = (word, seed) => loadFont().then(() => { trace(word, seed); });

// The seed of each word of a text
export const seedOf = (seed, index) => `${seed}-${index}`;

// Traces a word. Sizes are in ems, so that it fits any text size.
function trace(word, seed) {
    const key = `${seed}/${word}`;
    if (!traced.has(key)) traced.set(key, traceNew(word, seed));
    return traced.get(key);
}

function traceNew(word, seed) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const setUp = () => {
        context.font = FONT;
        context.letterSpacing = `${SPACING * SIZE}px`;
    };
    setUp();
    const size = context.measureText(word);
    const [ascent, descent] = [size.fontBoundingBoxAscent, size.fontBoundingBoxDescent];
    const width = Math.ceil(size.width) + PAD * 2;
    const height = Math.ceil(ascent + descent) + PAD * 2;
    canvas.width = width;
    canvas.height = height;
    setUp(); // changing the size resets it
    context.fillText(word, PAD, PAD + ascent);
    const { data } = context.getImageData(0, 0, width, height);
    const inside = (x, y) => {
        const px = Math.round(x);
        const py = Math.round(y);
        return px >= 0 && py >= 0 && px < width && py < height && data[(py * width + px) * 4 + 3] > 127;
    };
    return {
        width,
        height,
        advance: size.width / SIZE,
        shading: traceShading(seed, inside, width, height),
        outline: traceOutline(seed, inside, width, height)
    };
}

function Word({ word, seed, ink, tool, fixed }) {
    const [drawing, setDrawing] = useState(() => traced.get(`${seed}/${word}`) ?? null);
    const [failed, setFailed] = useState(false);
    const isDrawn = useRedraw(tool);

    useEffect(() => {
        let isCurrent = true;
        loadFont().then(() => { if (isCurrent) setDrawing(trace(word, seed)); }).catch(error => {
            console.error('Error drawing letters:', error);
            setFailed(true);
        });
        return () => { isCurrent = false; };
    }, [word, seed]);

    if (failed) return <span className={`ink-${ink}`}>{word}</span>;
    if (!drawing) return <span className={styles.letters}>{word}</span>;

    const { width, height, advance, shading, outline } = drawing;
    const mark = { ink, width, height, fixed, drawn: fixed || isDrawn };
    return (
        <span className={styles.word} style={{ width: `${advance}em` }}>
            <span className={styles.letters}>{word}</span>
            <span
                className={styles.drawing}
                style={{ '--width': `${width / SIZE}em`, '--height': `${height / SIZE}em`, left: `${-PAD / SIZE}em` }}
            >
                <Mark key={`shading-${tool}`} {...mark} strokes={shading} className={styles.fine} duration={900} delay={450} />
                <Mark key={`outline-${tool}`} {...mark} strokes={outline} className={`mark-line ${styles.fine}`} duration={600} />
            </span>
        </span>
    );
}

// Words in hand-drawn bubble letters. They are written again when `tool` changes,
// unless they are `fixed`.
// To a screen reader, and for copying, they are ordinary text.
export default function Lettering({ children: text, seed, ink = 'hand', tool, fixed = false }) {
    return text.split(' ').map((word, i) => (
        <span key={i}>{i > 0 && ' '}<Word word={word} seed={seedOf(seed, i)} ink={ink} tool={tool} fixed={fixed} /></span>
    ));
}
