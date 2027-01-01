import { memo, useMemo, useRef } from 'react';
import { completedLines, FREE_POSITION, hasPhotos, ITEM_COUNT, POSITIONS, toItemIndex, toPosition } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { INK, inkClass } from '../inks.js';
import { grid, ring, scratch, scribble } from '../ink/marks.js';
import { useRedraw } from '../ink/useRedraw.js';
import { useIsScratch } from '../theme.js';
import { useMedia } from '../useMedia.js';
import styles from './Card.module.css';
import { useWordBoxes } from './useWordBoxes.js';

export const SCRIBBLE_TIME = 660;
const RING_TIME = 750;
const ALL_LINES = completedLines(Array.from({ length: ITEM_COUNT }, (_, i) => i));

function useShading(tool, seed, height, words) {
    return useMemo(
        () => (tool === 'toothpick' ? scratch : scribble)(seed, 100, height, words),
        [tool, seed, height, words]
    );
}

// A little print in the corner: this square has photos to look at
function PhotoMark() {
    return (
        <svg className={styles.photo} viewBox="0 0 24 27" aria-hidden="true">
            <path className={styles.photoPaper} d="M2 2H22V25H2Z" />
            <path className={styles.photoSky} d="M5 5H19V19H5Z" />
            <circle className={styles.photoSun} cx="14.500" cy="9" r="2.200" />
            <path className={styles.photoHill} d="M5 19V15.500L9.500 11L13.500 15L15.500 13.500L19 16.500V19Z" />
        </svg>
    );
}

const Square = memo(function Square({ index, seed, height, text, words, done, withPhotos, tool, isDrawn, making, isWriting, canOpen, onOpen }) {
    const strokes = useShading(tool, seed, height, words);
    return (
        <button
            type="button"
            className={`${styles.square} ${isWriting ? styles.writing : ''}`}
            data-square={index}
            disabled={!canOpen}
            // Moving the writing slip here must not close a phone's keyboard
            onMouseDown={making ? event => event.preventDefault() : undefined}
            onClick={() => onOpen(index)}
        >
            <Mark ink={INK.shading} key={tool} firm={tool === 'toothpick'} strokes={strokes} width={100} height={height} drawn={done && isDrawn} duration={SCRIBBLE_TIME} />
            <span className={`${styles.text} ${inkClass('words')}`} style={{ '--length': text.length }} data-words>{text}</span>
            {withPhotos && <PhotoMark />}
            {done && <span className="visually-hidden">, done{withPhotos && ', with photos'}</span>}
            {!text && <span className="visually-hidden">Empty square {index + 1}</span>}
        </button>
    );
});

function FreeSquare({ seed, height, words, tool, drawn }) {
    const strokes = useShading(tool, seed, height, words);
    return (
        <div className={`${styles.square} ${styles.free}`} data-square="free">
            <Mark ink={INK.shading} key={tool} firm={tool === 'toothpick'} strokes={strokes} width={100} height={height} drawn={drawn} duration={SCRIBBLE_TIME} />
            <span className={`${styles.text} ${inkClass('words')}`} data-words>Free</span>
        </div>
    );
}

// The ring around one line of five. It is only worked out once there is a bingo.
function Ring({ line, seed, height, words, drawn }) {
    const wasDrawn = useRef(drawn);
    wasDrawn.current ||= drawn;
    const isNeeded = wasDrawn.current;
    const strokes = useMemo(() => {
        if (!isNeeded) return [];
        const centre = (position) => [(position % 5) * 100 + 50, Math.floor(position / 5) * height + height / 2];
        const [from, to] = [centre(line[0]), centre(line[4])];
        const radius = from[1] === to[1] ? height / 2 - 1 : 47;
        const end = from[0] === to[0] ? height / 2 - 2 : 50;
        return ring(seed, from, to, radius, end, words);
    }, [isNeeded, line, seed, height, words]);
    return (
        <Mark
            firm
            ink={INK.ring}
            className={styles.ring}
            strokes={strokes}
            width={500}
            height={height * 5}
            drawn={drawn}
            duration={RING_TIME}
            delay={SCRIBBLE_TIME + 80}
        />
    );
}

// The 5x5 card. Without `card` it is only the ruled grid, for while it loads.
// `making` is while it is being written, `writing` the square that is, and `isCut` while its squares are in pieces.
// Squares are 100 wide, and `squareHeight` high if it isn't up to the screen.
export default function Card({ seed, card, making = false, writing = null, isCut = false, squareHeight, canOpen, onOpen }) {
    // Taller squares on phones, where words need the lines
    const isPhone = useMedia('(max-width: 640px)');
    const height = squareHeight ?? (isPhone ? 136 : 100);
    const tool = useIsScratch() ? 'toothpick' : 'pencil';
    const isDrawn = useRedraw(tool);
    const gridStrokes = useMemo(() => grid(`${seed}-grid`, 5, 5, 100, height), [seed, height]);
    const element = useRef(null);
    const words = useWordBoxes(element, card?.items, height);
    // All words, from where they are in their square to where that is on the card
    const allWords = useMemo(() => Object.entries(words).flatMap(([key, boxes]) => {
        const position = key === 'free' ? FREE_POSITION : toPosition(Number(key));
        return boxes.map(box => ({
            ...box, x: box.x + (position % 5) * 100, y: box.y + Math.floor(position / 5) * height
        }));
    }), [words, height]);
    const marked = card?.markedCells ?? [];
    const ringed = new Set(completedLines(marked).map(line => line.join('-')));

    return (
        <div ref={element} className={`${styles.card} ${isCut ? styles.cut : ''}`} style={{ aspectRatio: `500 / ${height * 5}` }}>
            {card && (
                <div className={styles.squares}>
                    {POSITIONS.map(position => {
                        if (position === FREE_POSITION) {
                            return <FreeSquare key="free" seed={`${seed}-free`} height={height} words={words.free} tool={tool} drawn={card.randomized && isDrawn} />;
                        }
                        const index = toItemIndex(position);
                        const done = marked.includes(index);
                        return (
                            <Square
                                key={index}
                                index={index}
                                seed={`${seed}-${index}`}
                                height={height}
                                text={card.items[index]}
                                words={words[index]}
                                done={done}
                                withPhotos={done && hasPhotos(card.cellDetails[index])}
                                tool={tool}
                                isDrawn={isDrawn}
                                making={making}
                                isWriting={writing === index}
                                canOpen={canOpen(done)}
                                onOpen={onOpen}
                            />
                        );
                    })}
                </div>
            )}
            <Mark ink={INK.grid} key={tool} firm strokes={gridStrokes} width={500} height={height * 5} drawn={!isCut && isDrawn} />
            {card && ALL_LINES.map(line => {
                const key = line.join('-');
                return <Ring key={`${tool}-${key}`} line={line} seed={`${seed}-${key}`} height={height} words={allWords} drawn={ringed.has(key) && isDrawn} />;
            })}
        </div>
    );
}
