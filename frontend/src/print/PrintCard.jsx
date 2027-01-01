import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { FREE_POSITION, toPosition } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { grid, smallCard } from '../ink/marks.js';
import { INK } from '../inks.js';
import Slip from '../paper/Slip.jsx';
import Button from '../ui/Button.jsx';
import styles from './PrintCard.module.css';
import PrintedCard from './PrintedCard.jsx';

function Choice({ card, colored, onClick, children }) {
    const seed = `${card.userId}-${card.year}`;
    const done = colored ? [FREE_POSITION, ...card.markedCells.map(toPosition)] : [];
    return (
        <button type="button" className={styles.choice} onClick={onClick}>
            <span className={styles.picture}>
                <Mark ink={INK.shading} firm fixed strokes={smallCard(seed, done)} width={250} height={250} />
                <Mark ink={INK.grid} firm fixed strokes={grid(`${seed}-grid`, 5, 5, 50, 50)} width={250} height={250} />
            </span>
            {children}
        </button>
    );
}

function PrintSlip({ card, origin, onPick, onClosed }) {
    const slip = useRef(null);

    async function pick(colored) {
        await slip.current?.close();
        onClosed();
        onPick(colored);
    }

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    return (
        <Slip ref={slip} label="Print this card" origin={origin} onAskClose={putDown}>
            <div className={styles.layout}>
                <h2 tabIndex={-1} data-focus>Print this card</h2>
                <div className={styles.choices}>
                    <Choice card={card} colored onClick={() => pick(true)}>As it is now</Choice>
                    <Choice card={card} onClick={() => pick(false)}>Blank, to color in by hand</Choice>
                </div>
                <div><Button kind="quiet" onClick={putDown}>Not now</Button></div>
            </div>
        </Slip>
    );
}

// The print button of a card. It also takes care of what comes out when someone
// prints from the browser's own menu.
export default function PrintCard({ card }) {
    const button = useRef(null);
    const [isAsking, setIsAsking] = useState(false);
    // What is laid out for the printer, if anything: { colored }. It stays after
    // printing, as phones are still busy with it when they say they are done.
    const [page, setPage] = useState(null);
    const isLaidOut = page !== null;

    useEffect(() => {
        if (isLaidOut) return;
        const layOut = () => flushSync(() => setPage({ colored: true }));
        window.addEventListener('beforeprint', layOut);
        return () => window.removeEventListener('beforeprint', layOut);
    }, [isLaidOut]);

    function print(colored) {
        flushSync(() => setPage({ colored }));
        window.print();
        // The next time may be from the browser's menu
        setPage(current => current && { colored: true });
    }

    return (
        <>
            <span ref={button}>
                <Button kind="quiet" onClick={() => (card.markedCells.length ? setIsAsking(true) : print(false))}>Print</Button>
            </span>
            {isAsking && (
                <PrintSlip card={card} origin={() => button.current} onPick={print} onClosed={() => setIsAsking(false)} />
            )}
            {page && <PrintedCard key={page.colored} card={card} colored={page.colored} />}
        </>
    );
}
