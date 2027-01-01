import { useMemo, useRef } from 'react';
import { FREE_POSITION, toPosition } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { grid, smallCard } from '../ink/marks.js';
import { INK } from '../inks.js';
import { useFlight } from '../paper/useFlight.js';
import Foil from '../scratch/Foil.jsx';
import styles from './SmallCard.module.css';

// A card seen from far away: too small for words, so only the color is left.
// It is a sheet of its own, so that it can come up and become the real one.
// `isOpening` is while the browser does that, or puts it back.
export default function SmallCard({ card, isOpening }) {
    const seed = `${card.userId}-${card.year}`;
    const element = useRef(null);
    useFlight(element, `${card.userId}/${card.year}`);
    const lines = useMemo(() => grid(`${seed}-grid`, 5, 5, 50, 50), [seed]);
    const done = card.randomized ? [FREE_POSITION, ...card.markedCells.map(toPosition)].join() : '';
    const shading = useMemo(() => smallCard(seed, done ? done.split(',').map(Number) : []), [seed, done]);
    return (
        <div ref={element} className={styles.card} style={{ viewTransitionName: isOpening ? 'open-card' : undefined }} aria-hidden="true">
            <Foil />
            {/* Another shape of mark, not more of the same: drawn at once */}
            <Mark key={done} ink={INK.shading} firm fixed strokes={shading} width={250} height={250} />
            <Mark ink={INK.grid} firm fixed strokes={lines} width={250} height={250} />
        </div>
    );
}
