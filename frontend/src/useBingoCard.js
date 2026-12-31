import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import * as api from './api.js';
import { countBingos, ITEM_COUNT } from './bingo.js';
import { launchConfetti, sleep } from './utils.js';

const SWAP_COUNT = 40;
const SWAP_EASING = 'cubic-bezier(0.68, -0.55, 0.265, 1.55)';

const cardKey = (userId, year) => `${userId}/${year}`;

const emptyCard = () => ({
    userId: null,
    year: null,
    data: { userName: '', year: new Date().getFullYear(), items: Array(ITEM_COUNT).fill('') },
    progress: { markedCells: [], cellDetails: {}, randomized: false }
});

function swapped(items, a, b) {
    const next = [...items];
    [next[a], next[b]] = [next[b], next[a]];
    return next;
}

// The current user's card, and everything that changes it
export function useBingoCard() {
    const [card, setCard] = useState(emptyCard);
    const [shuffling, setShuffling] = useState(false);
    // Set at once, unlike the state, so that a double click can't start two shuffles
    const isShuffling = useRef(false);
    const [highlighted, setHighlighted] = useState([]);
    const [pulsing, setPulsing] = useState(null);
    // Card cell elements by item index, for the shuffle animation
    const cellRefs = useRef([]);
    // The card that should be on screen. Work that finishes after a switch to
    // another user or year must not be shown on that card.
    const shownKey = useRef(null);

    function changeCard(key, change) {
        setCard(current => (cardKey(current.userId, current.year) === key ? change(current) : current));
    }

    // Show a card from the server, which has both the items and the progress
    function showSaved(saved) {
        changeCard(cardKey(saved.userId, saved.year), current => ({ ...current, data: saved, progress: saved }));
    }

    async function loadCard(userId, year) {
        const key = cardKey(userId, year);
        shownKey.current = key;
        if (!userId || !year) {
            setCard(emptyCard());
            return;
        }

        let next = { ...emptyCard(), userId, year };
        try {
            const saved = await api.getCard(userId, year);
            next = { userId, year, data: saved, progress: saved };
        } catch (error) {
            console.error('Error loading bingo card:', error);
        }
        if (shownKey.current === key) setCard(next);
    }

    async function completeItem(itemIndex, details) {
        const { userId, year, progress } = card;
        const before = progress.markedCells;
        const markedCells = before.includes(itemIndex) ? before : [...before, itemIndex].sort((a, b) => a - b);

        await api.updateSquareDetails(userId, year, itemIndex, details);
        showSaved(await api.updateProgress(userId, year, { markedCells }));

        setPulsing(itemIndex);
        if (countBingos(markedCells) > countBingos(before)) launchConfetti();
    }

    async function unmarkItem(itemIndex) {
        const { userId, year, progress } = card;
        const markedCells = progress.markedCells.filter(index => index !== itemIndex);

        await api.deleteSquareDetails(userId, year, itemIndex);
        showSaved(await api.updateProgress(userId, year, { markedCells }));
    }

    async function resetProgress() {
        showSaved(await api.resetProgress(card.userId, card.year));
    }

    async function animateSwap(key, items, a, b, speed) {
        const isShown = () => shownKey.current === key;
        const next = swapped(items, a, b);
        if (!isShown()) return next;

        setHighlighted([a, b]);
        await sleep(300 / speed);
        flushSync(() => setHighlighted([]));

        const cellA = cellRefs.current[a];
        const cellB = cellRefs.current[b];
        const rectA = cellA.getBoundingClientRect();
        const rectB = cellB.getBoundingClientRect();
        const x = rectB.left - rectA.left;
        const y = rectB.top - rectA.top;

        const duration = 500 / speed;
        const options = { duration, easing: SWAP_EASING, fill: 'forwards' };
        const animations = [
            cellA.animate({ transform: ['none', `translate(${x}px, ${y}px)`] }, options),
            cellB.animate({ transform: ['none', `translate(${-x}px, ${-y}px)`] }, options)
        ];
        await sleep(duration);

        // Swap the text in the same frame as the cells jump back, so that the
        // jump can't be seen.
        flushSync(() => changeCard(key, current => ({ ...current, data: { ...current.data, items: next } })));
        animations.forEach(animation => animation.cancel());

        await sleep(100 / speed);
        return next;
    }

    // Shuffle with an animation. This uses up the card's one randomization.
    async function shuffleCard() {
        if (isShuffling.current) return;
        const { userId, year } = card;
        const key = cardKey(userId, year);
        isShuffling.current = true;
        setShuffling(true);
        try {
            let { items } = await api.getCard(userId, year);

            for (let swap = 0; swap < SWAP_COUNT; swap++) {
                const a = Math.floor(Math.random() * ITEM_COUNT);
                const b = (a + 1 + Math.floor(Math.random() * (ITEM_COUNT - 1))) % ITEM_COUNT;
                // Speeds up from 1x to 5x
                items = await animateSwap(key, items, a, b, 1 + (swap / SWAP_COUNT) * 4);
            }

            await api.saveCard(userId, year, items);
            await api.resetProgress(userId, year);
            showSaved(await api.updateProgress(userId, year, { randomized: true }));
        } catch (error) {
            console.error('Error randomizing card:', error);
            alert('Failed to randomize the card. Please try again.');
            if (shownKey.current === key) await loadCard(userId, year);
        } finally {
            isShuffling.current = false;
            setShuffling(false);
        }
    }

    // Shuffle without the animation, for developer mode
    async function shuffleInstantly() {
        const { userId, year } = card;
        let { items } = await api.getCard(userId, year);
        for (let i = items.length - 1; i > 0; i--) {
            items = swapped(items, i, Math.floor(Math.random() * (i + 1)));
        }

        await api.saveCard(userId, year, items);
        showSaved(await api.resetProgress(userId, year));
    }

    return {
        card,
        cellRefs,
        shuffling,
        highlighted,
        pulsing,
        clearPulse: () => setPulsing(null),
        loadCard,
        completeItem,
        unmarkItem,
        resetProgress,
        shuffleCard,
        shuffleInstantly
    };
}
