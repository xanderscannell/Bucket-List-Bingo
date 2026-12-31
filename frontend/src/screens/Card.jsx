import { memo, useMemo, useRef } from 'react';
import { completedLines, FREE_POSITION, ITEM_COUNT, POSITIONS, toItemIndex, toPosition } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { INK, inkClass } from '../inks.js';
import { chain, grid, ring, scratch, scribble } from '../ink/marks.js';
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

const Square = memo(function Square({ index, seed, height, text, words, done, tool, isDrawn, making, isWriting, canOpen, onOpen }) {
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
            <span className={`${styles.text} ${inkClass('words')}`} data-words>{text}</span>
            {done && <span className="visually-hidden">, done</span>}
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

// The 5x5 card. Without `card` it is only the ruled grid, for while it loads.
// `making` is while it is being written, `writing` the square that is, and `isCut` while its squares are in pieces.
export default function Card({ seed, card, making = false, writing = null, isCut = false, canOpen, onOpen }) {
    // Taller squares on phones, where words need the lines
    const height = useMedia('(max-width: 640px)') ? 136 : 100;
    const tool = useIsScratch() ? 'toothpick' : 'pencil';
    const isDrawn = useRedraw(tool);
    const gridStrokes = useMemo(() => grid(`${seed}-grid`, 5, 5, 100, height), [seed, height]);
    const element = useRef(null);
    const words = useWordBoxes(element, card?.items, height);
    const rings = useMemo(() => {
        // All words, from where they are in their square to where that is on the card
        const all = Object.entries(words).flatMap(([key, boxes]) => {
            const position = key === 'free' ? FREE_POSITION : toPosition(Number(key));
            return boxes.map(box => ({
                ...box, x: box.x + (position % 5) * 100, y: box.y + Math.floor(position / 5) * height
            }));
        });
        const centre = (position) => [(position % 5) * 100 + 50, Math.floor(position / 5) * height + height / 2];
        return ALL_LINES.map(line => {
            const key = line.join('-');
            const [from, to] = [centre(line[0]), centre(line[4])];
            const isDiagonal = from[0] !== to[0] && from[1] !== to[1];
            const radius = from[1] === to[1] ? height / 2 - 1 : 47;
            const strokes = isDiagonal
                ? chain(`${seed}-${key}`, line.map(centre), 100, height)
                : ring(`${seed}-${key}`, from, to, radius, all);
            return { key, strokes };
        });
    }, [seed, height, words]);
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
            {card && rings.map(({ key, strokes }) => (
                <Mark
                    key={`${tool}-${key}`}
                    firm
                    ink={INK.ring}
                    className={styles.ring}
                    strokes={strokes}
                    width={500}
                    height={height * 5}
                    drawn={ringed.has(key) && isDrawn}
                    duration={RING_TIME}
                    delay={SCRIBBLE_TIME + 80}
                />
            ))}
        </div>
    );
}
