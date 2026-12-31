import { memo, useEffect, useMemo, useState } from 'react';
import { completedLines, FREE_POSITION, ITEM_COUNT, POSITIONS, toItemIndex } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { INK, inkClass } from '../inks.js';
import { grid, ring, scratch, scribble } from '../ink/marks.js';
import { useIsScratch } from '../theme.js';
import { useMedia } from '../useMedia.js';
import styles from './Card.module.css';

export const SCRIBBLE_TIME = 660;
const RING_TIME = 750;
const ALL_LINES = completedLines(Array.from({ length: ITEM_COUNT }, (_, i) => i));

// With another tool, everything is drawn again. False until that starts.
function useRedraw(tool) {
    const [drawnWith, setDrawnWith] = useState(tool);
    useEffect(() => {
        const frame = requestAnimationFrame(() => setDrawnWith(tool));
        return () => cancelAnimationFrame(frame);
    }, [tool]);
    return drawnWith === tool;
}

function useShading(tool, seed, height) {
    return useMemo(() => (tool === 'toothpick' ? scratch : scribble)(seed, 100, height), [tool, seed, height]);
}

const Square = memo(function Square({ index, seed, height, text, done, tool, isDrawn, making, isWriting, canOpen, onOpen }) {
    const strokes = useShading(tool, seed, height);
    return (
        <button
            type="button"
            className={`${styles.square} ${done ? styles.done : ''} ${isWriting ? styles.writing : ''}`}
            data-square={index}
            disabled={!canOpen}
            // Moving the writing slip here must not close a phone's keyboard
            onMouseDown={making ? event => event.preventDefault() : undefined}
            onClick={() => onOpen(index)}
        >
            <Mark ink={INK.shading} key={tool} firm={tool === 'toothpick'} strokes={strokes} width={100} height={height} drawn={done && isDrawn} duration={SCRIBBLE_TIME} />
            <span className={`${styles.text} ${inkClass('words')}`}>{text}</span>
            {done && <span className="visually-hidden">, done</span>}
            {!text && <span className="visually-hidden">Empty square {index + 1}</span>}
        </button>
    );
});

function FreeSquare({ seed, height, tool, drawn }) {
    const strokes = useShading(tool, seed, height);
    return (
        <div className={`${styles.square} ${styles.free} ${styles.done}`}>
            <Mark ink={INK.shading} key={tool} firm={tool === 'toothpick'} strokes={strokes} width={100} height={height} drawn={drawn} duration={SCRIBBLE_TIME} />
            <span className={`${styles.text} ${inkClass('words')}`}>Free</span>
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
    const rings = useMemo(() => {
        const centre = (position) => [(position % 5) * 100 + 50, Math.floor(position / 5) * height + height / 2];
        return ALL_LINES.map(line => {
            const [from, to] = [centre(line[0]), centre(line[4])];
            const radius = from[1] === to[1] ? height / 2 - 1 : 47;
            return { key: line.join('-'), strokes: ring(`${seed}-${line.join('-')}`, from, to, radius) };
        });
    }, [seed, height]);
    const marked = card?.markedCells ?? [];
    const ringed = new Set(completedLines(marked).map(line => line.join('-')));

    return (
        <div className={`${styles.card} ${isCut ? styles.cut : ''}`} style={{ aspectRatio: `500 / ${height * 5}` }}>
            {card && (
                <div className={styles.squares}>
                    {POSITIONS.map(position => {
                        if (position === FREE_POSITION) {
                            return <FreeSquare key="free" seed={`${seed}-free`} height={height} tool={tool} drawn={card.randomized && isDrawn} />;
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
