import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { bingoHistory, ITEM_COUNT } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { pace, run } from '../ink/marks.js';
import { INK } from '../inks.js';
import { useIsScratch } from '../theme.js';
import { prefersReducedMotion, useMedia } from '../useMedia.js';
import styles from './Runner.module.css';

const DELAY = 200;

// How far each line has been drawn since the app was opened. The race is run
// once. After that only new squares are drawn.
const drawnBefore = new Map();

// Calls back when the browser has nothing else to do, or after a while anyway.
// Safari can't tell. Returns a function that calls it off.
function whenQuiet(callback) {
    if (!window.requestIdleCallback) {
        const timer = setTimeout(callback, 200);
        return () => clearTimeout(timer);
    }
    const request = requestIdleCallback(callback, { timeout: 1500 });
    return () => cancelIdleCallback(request);
}

function Line({ seed, bingos }) {
    const isPhone = useMedia('(max-width: 640px)');
    const isScratch = useIsScratch();
    const pencil = useRef(null);
    const count = bingos.length;
    const [from] = useState(() => Math.min(drawnBefore.get(seed) ?? 0, count));
    const [isReady, setIsReady] = useState(false);

    const step = isPhone ? 10 : 22;
    const [width, height] = [step * ITEM_COUNT, isPhone ? 40 : 52];
    const { strokes, points, ends } = useMemo(() => run(seed, bingos, step, height), [seed, bingos, step, height]);
    const [old, recent] = useMemo(() => [strokes.slice(0, ends[from]), strokes.slice(ends[from])], [strokes, ends, from]);
    const duration = 250 + recent.length * 11;
    const place = ([x, y]) => ({ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` });

    // Once the rest of the page is there, so that the start isn't missed
    useEffect(() => {
        drawnBefore.set(seed, count);
        return whenQuiet(() => setIsReady(true));
    }, []);

    // The pencil goes along with the line as it is drawn. A layout effect, or it
    // would be seen at the end first.
    useLayoutEffect(() => {
        if (!isReady || recent.length === 0 || prefersReducedMotion()) return;
        const animation = pencil.current.animate(
            pace(recent).map((offset, i) => ({ ...place(points[ends[from] + i]), offset })),
            { duration, delay: DELAY, fill: 'backwards' }
        );
        return () => animation.cancel();
    }, [isReady]);

    // It wears down: a long pencil has most of the year still in it
    const long = (isPhone ? 1 : 1.35) * (112 - (count / ITEM_COUNT) * 78);
    const mark = { className: 'mark-line', ink: INK.tally, firm: true, width, height };
    return (
        <div className={styles.track} style={{ aspectRatio: `${width} / ${height}` }} aria-hidden="true">
            <div className={styles.ticks} style={{ backgroundSize: `${100 / ITEM_COUNT}% 100%` }} />
            <Mark {...mark} fixed strokes={old} />
            <Mark {...mark} strokes={recent} drawn={isReady} duration={duration} delay={DELAY} />
            <svg
                ref={pencil}
                className={styles.pencil}
                style={{ ...place(isReady ? points.at(-1) : points[ends[from]]), width: long }}
                viewBox={`0 0 ${long} 18`}
            >
                {isScratch ? (
                    <path className={styles.toothpick} d={`M1 9 20 5.500H${long - 1}V12.500H20Z`} />
                ) : (
                    <>
                        <path className={styles.color} d={`M22 1.500H${long - 1}V16.500H22Z`} />
                        <path className={styles.wood} d="M1 9 22 1.500Q19 4 22 6.500Q19 9 22 11.500Q19 14 22 16.500Z" />
                        <path className={styles.color} d="M1 9 8 6.600Q9.500 9 8 11.400Z" />
                        <path className={styles.edge} d={`M22 6.500H${long - 1}M22 11.500H${long - 1}`} />
                    </>
                )}
            </svg>
        </div>
    );
}

// A player's pencil, and the line it has drawn this year: one step for every
// square, and a loop for every bingo
export default function Runner({ card }) {
    const history = bingoHistory(card).join();
    const bingos = useMemo(() => (history ? history.split(',').map(Number) : []), [history]);
    return <Line key={history} seed={`${card.userId}-${card.year}`} bingos={bingos} />;
}
