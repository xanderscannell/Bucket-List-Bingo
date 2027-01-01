import { memo, useMemo, useRef } from 'react';
import Mark from '../ink/Mark.jsx';
import { scratch, scribble } from '../ink/marks.js';
import { seededRandom } from '../ink/random.js';
import { INK, inkClass } from '../inks.js';
import { thumbnail } from '../paper/Prints.jsx';
import { pencilStyle } from '../pencils.js';
import Foil from '../scratch/Foil.jsx';
import { useWordBoxes } from '../screens/useWordBoxes.js';
import { useIsScratch } from '../theme.js';
import { shortDate } from '../utils.js';
import styles from './Polaroid.module.css';

// How wide a square counts as here. They are bigger than on a card, with the same pencil.
const SIZE = 150;

// Without a photo, the picture is the colored in square itself
function SquarePicture({ entry }) {
    const element = useRef(null);
    const isScratch = useIsScratch();
    const { square: words } = useWordBoxes(element, entry, 100);
    const strokes = useMemo(() => {
        const scale = SIZE / 100;
        const boxes = words?.map(({ x, y, w, h }) => ({ x: x * scale, y: y * scale, w: w * scale, h: h * scale }));
        return (isScratch ? scratch : scribble)(entry.id, SIZE, SIZE, boxes);
    }, [entry.id, isScratch, words]);
    return (
        <div ref={element} className={styles.picture}>
            <div data-square="square" className={styles.square}>
                <Mark ink={INK.shading} firm={isScratch} strokes={strokes} width={SIZE} height={SIZE} />
                <span data-words className={`${styles.words} ${inkClass('words')}`}>{entry.item}</span>
            </div>
        </div>
    );
}

export function Tack() {
    return (
        <svg className={styles.tack} viewBox="0 0 26 26" aria-hidden="true">
            <ellipse className={styles.shade} cx="15" cy="17" rx="9" ry="7.500" />
            <circle className={styles.head} cx="12" cy="12" r="9" />
            <circle className={styles.top} cx="11" cy="10.500" r="4.700" />
        </svg>
    );
}

// Something that was done, as a polaroid on the board. It hangs from its tack, a
// little askew. `onOpen` gets the entry.
export default memo(function Polaroid({ entry, onOpen }) {
    const isScratch = useIsScratch();
    const { item, notes, photos, card, date, bingos } = entry;
    const style = useMemo(() => {
        const { between } = seededRandom(`${entry.id}-pin`);
        return {
            '--tilt': `${between(-4, 4).toFixed(1)}deg`,
            '--behind': `${(between(2, 3.4) * (between(-1, 1) < 0 ? -1 : 1)).toFixed(1)}deg`,
            '--drop': `${between(0, 18).toFixed(0)}px`,
            '--tack': `${between(42, 58).toFixed(0)}%`,
            '--shift': `${between(-600, 0).toFixed(0)}px`
        };
    }, [entry.id]);
    return (
        <li className={styles.place} style={{ ...style, ...(!isScratch && pencilStyle(card.color)) }}>
            <button type="button" className={`${styles.polaroid} ${photos.length > 1 ? styles.several : ''}`} data-entry={entry.id} onClick={() => onOpen(entry)}>
                <span className={styles.print}>
                    {photos.length > 0 ? (
                        <img className={styles.picture} src={thumbnail(photos[0])} alt="" loading="lazy" />
                    ) : (
                        <><Foil /><SquarePicture entry={entry} /></>
                    )}
                    <span className={styles.label}>
                        {photos.length > 0 && <span className={styles.item}>{item}</span>}
                        {notes && <span className={styles.notes}>{notes}</span>}
                        <span className={styles.who}>
                            <b className={inkClass('name')}>{card.userName}</b>{' '}
                            <time dateTime={date}>{shortDate(date)}</time>
                            {bingos > 0 && <b className={styles.bingo}>{' '}Bingo!</b>}
                        </span>
                    </span>
                </span>
                <Tack />
            </button>
        </li>
    );
});
