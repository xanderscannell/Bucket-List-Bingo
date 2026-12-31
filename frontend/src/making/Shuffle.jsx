import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { toPosition } from '../bingo.js';
import { inkClass } from '../inks.js';
import cardStyles from '../screens/Card.module.css';
import { prefersReducedMotion } from '../useMedia.js';
import { home, matchPieces, pilePlace, push, slide } from './pile.js';
import Scissors from './Scissors.jsx';
import styles from './Shuffle.module.css';

const CUT_TIME = 150;
const GAP = 0.025;

const place = ({ x, y, r }, scale = 1) => (
    `translate(${(x * 100).toFixed(2)}%, ${(y * 100).toFixed(2)}%) rotate(${r.toFixed(2)}deg) scale(${scale})`
);

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Cuts the card into its squares and heaps them up, for the player to stir.
// onPiled is called when they can. Then ref.layOut(newItems) deals them back out
// in their new order, and ref.putBack() undoes it all.
export default function Shuffle({ ref, items, onPiled }) {
    const area = useRef(null);
    const scissors = useRef(null);
    const elements = useRef([]);
    const [pieces] = useState(() => (
        items.map((_, i) => ({ ...home(toPosition(i)), vx: 0, vy: 0, vr: 0 }))
    ));
    const canStir = useRef(false);
    const loop = useRef(null);
    const last = useRef(null);

    const show = (i) => { elements.current[i].style.transform = place(pieces[i]); };
    const flip = (i, faceDown) => elements.current[i].classList.toggle(styles.faceDown, faceDown);

    // Moves a piece to a new place. `lift` carries it there through the air.
    function fly(i, to, { duration, delay = 0, easing = 'ease-out', lift = false }) {
        const from = { ...pieces[i] };
        Object.assign(pieces[i], to, { vx: 0, vy: 0, vr: 0 });
        show(i);
        if (prefersReducedMotion()) return Promise.resolve();
        const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - 0.35, r: from.r * 0.3 };
        const frames = [place(from), ...(lift ? [place(middle, 1.18)] : []), place(pieces[i])];
        return elements.current[i].animate(
            frames.map(transform => ({ transform })),
            { duration, delay, easing, fill: 'backwards' }
        ).finished;
    }

    // Four cuts down and four across, back and forth. The paper parts behind the scissors.
    async function cut() {
        const element = scissors.current;
        for (let line = 0; line < 8; line++) {
            const isDown = line < 4;
            const at = (line % 4) + 0.5;
            const forward = line % 2 === 0;
            const [start, end] = forward ? [-0.9, 4.6] : [4.9, -0.6];
            const turn = (isDown ? 90 : 0) + (forward ? 0 : 180);
            const frames = [start, end].map(along => ({
                transform: place(isDown ? { x: at, y: along, r: turn } : { x: along, y: at, r: turn })
            }));
            element.style.opacity = 1;
            await element.animate(frames, { duration: CUT_TIME, easing: 'linear' }).finished;

            const axis = isDown ? 'x' : 'y';
            pieces.forEach((piece, i) => {
                const side = home(toPosition(i))[axis] > line % 4 ? 1 : -1;
                fly(i, { ...piece, [axis]: piece[axis] + side * GAP }, { duration: 160 });
            });
        }
        element.style.opacity = 0;
        await wait(180);
    }

    async function heap() {
        await Promise.all(pieces.map(async (_, i) => {
            const delay = Math.random() * 220;
            const landed = fly(i, pilePlace(), { duration: 480, delay, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' });
            flip(i, true);
            await landed;
        }));
    }

    useEffect(() => {
        async function start() {
            if (!prefersReducedMotion()) await cut();
            await heap();
            canStir.current = true;
            onPiled();
        }
        // Leaving cancels the animations, which ends this early
        start().catch(() => {});
        return () => {
            cancelAnimationFrame(loop.current);
            canStir.current = false;
            area.current?.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
        };
    }, []);

    function stopStirring() {
        canStir.current = false;
        cancelAnimationFrame(loop.current);
        loop.current = null;
    }

    useImperativeHandle(ref, () => ({
        async layOut(newItems) {
            stopStirring();
            let delay = 0;
            await Promise.all(matchPieces(items, newItems).map(async (piece, index) => {
                const start = delay;
                // Deals faster and faster
                delay += Math.max(45, 150 - index * 9);
                elements.current[piece].style.zIndex = 100 + index;
                const landed = fly(piece, home(toPosition(index)), {
                    duration: 460, delay: start, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)', lift: true
                });
                if (!prefersReducedMotion()) await wait(start + 90);
                if (elements.current[piece]) flip(piece, false);
                await landed;
            })).catch(() => {});
        },
        async putBack() {
            stopStirring();
            await Promise.all(pieces.map((_, i) => {
                flip(i, false);
                return fly(i, home(toPosition(i)), { duration: 420, delay: Math.random() * 120 });
            })).catch(() => {});
        }
    }));

    function stir(event) {
        const box = area.current.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * 5;
        const y = ((event.clientY - box.top) / box.height) * 5;
        const from = last.current;
        last.current = { x, y };
        if (!from || !canStir.current) return;
        push(pieces, x, y, x - from.x, y - from.y);
        if (loop.current) return;

        let before = performance.now();
        function step(now) {
            // A long gap, such as from switching tabs, mustn't throw the pieces about
            const moving = slide(pieces, Math.min(3, Math.max(0, now - before) / (1000 / 60)));
            before = now;
            pieces.forEach((_, i) => show(i));
            loop.current = moving ? requestAnimationFrame(step) : null;
        }
        loop.current = requestAnimationFrame(step);
    }

    const letGo = () => { last.current = null; };

    return (
        <div
            ref={area}
            className={styles.area}
            aria-hidden="true"
            onPointerDown={letGo}
            onPointerMove={stir}
            onPointerUp={letGo}
            onPointerLeave={letGo}
        >
            {items.map((text, i) => (
                <div
                    key={i}
                    ref={element => { elements.current[i] = element; }}
                    className={styles.piece}
                    style={{ transform: place(home(toPosition(i))) }}
                >
                    <div className={styles.paper}>
                        <div className={styles.front}><span className={`${cardStyles.text} ${inkClass('words')}`}>{text}</span></div>
                        <div className={styles.back} />
                    </div>
                </div>
            ))}
            <Scissors ref={scissors} />
        </div>
    );
}
