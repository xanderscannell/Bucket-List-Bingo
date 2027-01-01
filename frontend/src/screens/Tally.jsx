import { useMemo } from 'react';
import { ITEM_COUNT } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { INK } from '../inks.js';
import { tally } from '../ink/marks.js';
import { SCRIBBLE_TIME } from './Card.jsx';

// Counts squares in pencil: those done, or while the card is made, those written
export default function Tally({ seed, count, what = 'done', delay = SCRIBBLE_TIME }) {
    const { strokes, width } = useMemo(() => tally(`${seed}-tally`, ITEM_COUNT, 40), [seed]);
    // Each stroke is its own mark, so that only the new one is drawn
    const single = useMemo(() => strokes.map(stroke => [stroke]), [strokes]);
    return (
        <div
            role="img"
            aria-label={`${count} of ${ITEM_COUNT} ${what}`}
            style={{ position: 'relative', width: 200, aspectRatio: `${width} / 40` }}
        >
            {single.map((stroke, i) => (
                <Mark key={i} className="mark-line" ink={INK.tally} firm strokes={stroke} width={width} height={40} drawn={i < count} delay={delay} duration={160} />
            ))}
        </div>
    );
}
