import { useRef, useState } from 'react';
import * as api from '../api.js';
import { useRemoveCard, useShowCard } from '../data/queries.js';
import Slip from '../paper/Slip.jsx';
import { useWords } from '../theme.js';
import Button from '../ui/Button.jsx';
import { prefersReducedMotion } from '../useMedia.js';
import { creatableYears } from '../years.js';
import { lossesOf } from './startOver.js';
import styles from './ThisDevice.module.css';

// Off the desk with it
async function throwAway(sheet) {
    if (!sheet || prefersReducedMotion()) return;
    await sheet.animate(
        [{ transform: 'none' }, { transform: 'translate(-130vw, 12vh) rotate(-16deg)' }],
        { duration: 480, easing: 'cubic-bezier(0.5, -0.15, 0.85, 0.6)', fill: 'forwards' }
    ).finished.catch(() => {});
}

function StartOverSlip({ card, name, save, origin, onDeleted, onClosed }) {
    const slip = useRef(null);
    const showCard = useShowCard();
    const removeCard = useRemoveCard();
    const words = useWords();
    const [asking, setAsking] = useState(null); // 'reset', 'delete' or null
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState(null);
    const isDone = card.markedCells.length > 0;

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    async function attempt(action) {
        setBusy(true);
        setProblem(null);
        try {
            await action();
        } catch (error) {
            console.error('Error starting over:', error);
            setProblem('That didn’t work. Check your connection, then try again.');
            setBusy(false);
        }
    }

    const reset = () => attempt(async () => {
        const next = await api.resetProgress(card.userId, card.year);
        // Out of the way first, so that the rubbing out can be seen
        await putDown();
        await showCard(next);
    });

    const remove = () => attempt(async () => {
        // A change still on its way would bring the card back
        if (!(await save())) throw new Error('The last changes are not saved');
        await api.deleteCard(card.userId, card.year);
        const sheet = origin()?.closest('[data-sheet]');
        await slip.current?.close();
        await throwAway(sheet);
        await removeCard(card);
        onDeleted();
    });

    function renderContent() {
        if (asking === 'reset') {
            return (
                <div className={styles.buttons} role="alert">
                    <p>This takes away {lossesOf(card)}, for good. The goals stay where they are.</p>
                    <Button onClick={() => setAsking(null)}>Keep them</Button>
                    <Button kind="quiet" disabled={busy} onClick={reset}>{words.unmarkAll}</Button>
                </div>
            );
        }
        if (asking === 'delete') {
            const losses = lossesOf(card, true);
            return (
                <div className={styles.buttons} role="alert">
                    <p>
                        This deletes {name}’s {card.year} card{losses && ` with ${losses}`}, for good.
                        {creatableYears().includes(card.year) ? ' Then you can write a new one.' : ` You can’t make another one for ${card.year}.`}
                    </p>
                    <Button onClick={() => setAsking(null)}>Keep the card</Button>
                    <Button kind="quiet" disabled={busy} onClick={remove}>Delete the card</Button>
                </div>
            );
        }
        return (
            <>
                {isDone && (
                    <div className={styles.option}>
                        <p>Play the same card again from the beginning.</p>
                        <Button onClick={() => setAsking('reset')}>{words.unmarkAll}</Button>
                    </div>
                )}
                <div className={styles.option}>
                    <p>Throw this card away, with everything on it.</p>
                    <Button onClick={() => setAsking('delete')}>Delete the card</Button>
                </div>
                <div><Button kind="quiet" onClick={putDown}>Not now</Button></div>
            </>
        );
    }

    return (
        <Slip ref={slip} label="Start over" origin={origin} onAskClose={() => { if (!busy) putDown(); }}>
            <div className={styles.layout}>
                <h2 tabIndex={-1} data-focus>Start over</h2>
                {renderContent()}
                {problem && <p role="alert">{problem}</p>}
            </div>
        </Slip>
    );
}

// Resetting or deleting a card. `save` saves what is still being written.
export default function StartOver(props) {
    const button = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    return (
        <>
            <span ref={button}><Button kind="quiet" onClick={() => setIsOpen(true)}>Start over</Button></span>
            {isOpen && <StartOverSlip {...props} origin={() => button.current} onClosed={() => setIsOpen(false)} />}
        </>
    );
}
