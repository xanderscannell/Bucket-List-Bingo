import { useMemo } from 'react';
import { ITEM_COUNT } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { tally } from '../ink/marks.js';
import { SCRIBBLE_TIME } from './Card.jsx';

// How many squares are done, counted in pencil
export default function Tally({ seed, count }) {
    const { strokes, width } = useMemo(() => tally(`${seed}-tally`, ITEM_COUNT, 40), [seed]);
    // Each stroke is its own mark, so that only the new one is drawn
    const single = useMemo(() => strokes.map(stroke => [stroke]), [strokes]);
    return (
        <div
            role="img"
            aria-label={`${count} of ${ITEM_COUNT} done`}
            style={{ position: 'relative', width: 200, aspectRatio: `${width} / 40` }}
        >
            {single.map((stroke, i) => (
                <Mark key={i} firm strokes={stroke} width={width} height={40} drawn={i < count} delay={SCRIBBLE_TIME} />
            ))}
        </div>
    );
}
