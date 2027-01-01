import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import * as api from '../api.js';
import { ITEM_COUNT } from '../bingo.js';
import { useShowCard } from '../data/queries.js';
import Card from '../screens/Card.jsx';
import Button from '../ui/Button.jsx';
import { useWords } from '../theme.js';
import { prefersReducedMotion } from '../useMedia.js';
import styles from './Maker.module.css';
import Shuffle from './Shuffle.jsx';
import WritingSlip from './WritingSlip.jsx';
import { nextEmpty } from './writing.js';

// Slides the card and what is under it to their new place when the note above
// them changes height
function useSlide(table, note) {
    const last = useRef(null);
    useLayoutEffect(() => {
        const top = table.current.offsetTop;
        const moved = last.current && last.current.note !== note ? last.current.top - top : 0;
        last.current = { note, top };
        if (!moved || prefersReducedMotion()) return;
        // Not with a transform: it would lift the marks out from under the foil
        for (const element of [table.current, table.current.nextElementSibling]) {
            element?.animate(
                [{ top: `${moved}px` }, { top: 0 }],
                { duration: 380, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
            );
        }
    });
}

// The card, and everything for writing and shuffling it until it is in play.
// It stays when the card comes into play, so that the changes are drawn.
export default function Maker({ seed, card: latest, draft, canMake, canOpen, onOpen }) {
    const showCard = useShowCard();
    const words = useWords();
    const shuffle = useRef(null);
    const table = useRef(null);
    const [writing, setWriting] = useState(null); // the index of a square, or null
    const [stage, setStage] = useState(null); // 'cutting', 'piled', 'moving' or null
    // The card as it was cut up. News from the server mustn't change the pieces.
    const [cutCard, setCutCard] = useState(null);
    const [problem, setProblem] = useState(null);
    const [justShuffled, setJustShuffled] = useState(false);

    const card = stage ? cutCard : latest;
    const making = Boolean(card) && canMake && !card.randomized;
    const items = card?.items;
    const missing = making ? items.filter(item => !item.trim()).length : 0;
    const canWrite = making && !stage;

    async function cutUp() {
        setWriting(null);
        setProblem(null);
        setCutCard(card);
        setStage('cutting');
        // The server shuffles what it has, so it needs the last changes
        if (!(await draft.save())) {
            setStage(null);
            setProblem('Couldn’t save the card. Check your connection, then try again.');
        }
    }

    async function layOut() {
        setStage('moving');
        setProblem(null);
        try {
            const shuffled = await api.shuffleCard(card.userId, card.year, {});
            await shuffle.current?.layOut(shuffled.items);
            await showCard(shuffled);
            setJustShuffled(true);
            setStage(null);
        } catch (error) {
            console.error('Error shuffling card:', error);
            if (error.status === 409) {
                // Shuffled on another device, or squares are missing on the server
                const current = await api.getCard(card.userId, card.year).catch(() => null);
                if (current) await showCard(current);
                if (!current?.randomized) setProblem('The shuffle didn’t work. Check your squares, then try again.');
                setStage(null);
                return;
            }
            setProblem('That didn’t work. Check your connection, then try again.');
            setStage('piled');
        }
    }

    async function putBack() {
        setStage('moving');
        await shuffle.current?.putBack();
        setStage(null);
    }

    const openSquare = useCallback(
        (index) => (making ? setWriting(index) : onOpen(index)),
        [making, onOpen]
    );
    const canOpenSquare = (done) => (making ? !stage : canOpen(done));

    function renderNote() {
        if (justShuffled) return <p>You’re in play. When you’ve done something, tap its square to {words.markSentence}.</p>;
        if (!making) return null;
        if (stage) {
            return (
                <>
                    <p>Give the pile a stir, then lay the squares out. That’s your order for the whole year.</p>
                    <Button kind="hand" disabled={stage !== 'piled'} onClick={layOut}>Lay them out</Button>
                    <Button kind="quiet" disabled={stage !== 'piled'} onClick={putBack}>Cancel the shuffle</Button>
                </>
            );
        }
        if (missing === 0) {
            return (
                <>
                    <p>That’s all {ITEM_COUNT}. Tap a square to change it, or cut up the card to shuffle it.</p>
                    <Button kind="hand" onClick={cutUp}>Cut it up</Button>
                </>
            );
        }
        return (
            <>
                <p>
                    {missing === ITEM_COUNT
                        ? `Write ${ITEM_COUNT} things to do in ${card.year}, one in each square. You can paste a list, too.`
                        : `${missing} to go. It saves as you write.`}
                </p>
                <Button kind="hand" onClick={() => setWriting(nextEmpty(items))}>
                    {missing === ITEM_COUNT ? 'Start writing' : 'Keep writing'}
                </Button>
            </>
        );
    }

    useSlide(table, stage ? 'stir' : justShuffled ? 'play' : missing === 0 ? 'full' : 'write');
    const note = renderNote();
    const warning = problem ?? (draft.failed ? 'Not saved yet. Trying again.' : null);
    return (
        <>
            {(note || warning) && (
                <div className={styles.note}>
                    {note}
                    {warning && <p role="alert">{warning}</p>}
                </div>
            )}
            <div ref={table} className={styles.table}>
                <Card
                    seed={seed}
                    card={card}
                    making={making}
                    writing={canWrite ? writing : null}
                    isCut={Boolean(stage)}
                    canOpen={canOpenSquare}
                    onOpen={openSquare}
                />
                {canWrite && writing !== null && (
                    <WritingSlip
                        items={items}
                        index={writing}
                        onWrite={draft.write}
                        onMove={setWriting}
                        onClose={() => setWriting(null)}
                    />
                )}
                {stage && <Shuffle ref={shuffle} items={items} onPiled={() => setStage('piled')} />}
            </div>
        </>
    );
}
