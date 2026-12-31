import { memo, useMemo } from 'react';
import { completedLines, FREE_POSITION, ITEM_COUNT, POSITIONS, toItemIndex } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { grid, ring, scribble } from '../ink/marks.js';
import { useMedia } from '../useMedia.js';
import styles from './Card.module.css';

export const SCRIBBLE_TIME = 660;
const RING_TIME = 750;
const ALL_LINES = completedLines(Array.from({ length: ITEM_COUNT }, (_, i) => i));

const Square = memo(function Square({ index, seed, height, text, done, canOpen, onOpen }) {
    const strokes = useMemo(() => scribble(seed, 100, height), [seed, height]);
    return (
        <button
            type="button"
            className={styles.square}
            data-square={index}
            disabled={!canOpen}
            onClick={() => onOpen(index)}
        >
            <Mark strokes={strokes} width={100} height={height} drawn={done} duration={SCRIBBLE_TIME} />
            <span className={styles.text}>{text}</span>
            {done && <span className="visually-hidden">, done</span>}
        </button>
    );
});

function FreeSquare({ seed, height, drawn }) {
    const strokes = useMemo(() => scribble(seed, 100, height), [seed, height]);
    return (
        <div className={`${styles.square} ${styles.free}`}>
            <Mark strokes={strokes} width={100} height={height} drawn={drawn} duration={SCRIBBLE_TIME} />
            <span className={styles.text}>Free</span>
        </div>
    );
}

// The 5x5 card. Without `card` it is only the ruled grid, for while it loads.
export default function Card({ seed, card, canOpen, onOpen }) {
    // Taller squares on phones, where words need the lines
    const height = useMedia('(max-width: 640px)') ? 136 : 100;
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
        <div className={styles.card} style={{ aspectRatio: `500 / ${height * 5}` }}>
            {card && (
                <div className={styles.squares}>
                    {POSITIONS.map(position => {
                        if (position === FREE_POSITION) {
                            return <FreeSquare key="free" seed={`${seed}-free`} height={height} drawn={card.randomized} />;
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
                                canOpen={canOpen(done)}
                                onOpen={onOpen}
                            />
                        );
                    })}
                </div>
            )}
            <Mark firm strokes={gridStrokes} width={500} height={height * 5} />
            {card && rings.map(({ key, strokes }) => (
                <Mark
                    key={key}
                    firm
                    className={styles.ring}
                    strokes={strokes}
                    width={500}
                    height={height * 5}
                    drawn={ringed.has(key)}
                    duration={RING_TIME}
                    delay={SCRIBBLE_TIME + 80}
                />
            ))}
        </div>
    );
}
