import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import * as api from './api.js';
import { countBingos, ITEM_COUNT } from './bingo.js';
import { launchConfetti, sleep } from './utils.js';

const SWAP_COUNT = 40;
const SWAP_EASING = 'cubic-bezier(0.68, -0.55, 0.265, 1.55)';

const emptyCard = () => ({
    userId: null,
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
    // The user whose card should be on screen. Work that finishes after a
    // switch to another user must not be shown on that user's card.
    const shownUserId = useRef(null);

    function updateCard(userId, changes) {
        setCard(current => (current.userId === userId ? { ...current, ...changes } : current));
    }

    async function loadCard(userId) {
        shownUserId.current = userId;
        if (!userId) {
            setCard(emptyCard());
            return;
        }

        let next = { ...emptyCard(), userId };
        try {
            const [data, progress] = await Promise.all([api.getBingoData(userId), api.getProgress(userId)]);
            next = { userId, data, progress };
        } catch (error) {
            console.error('Error loading bingo card:', error);
        }
        if (shownUserId.current === userId) setCard(next);
    }

    async function completeItem(itemIndex, details) {
        const { userId, progress } = card;
        const before = progress.markedCells;
        const markedCells = before.includes(itemIndex) ? before : [...before, itemIndex].sort((a, b) => a - b);

        await api.updateCellDetails(userId, itemIndex, details);
        updateCard(userId, { progress: await api.updateProgress(userId, { markedCells }) });

        setPulsing(itemIndex);
        if (countBingos(markedCells) > countBingos(before)) launchConfetti();
    }

    async function unmarkItem(itemIndex) {
        const { userId, progress } = card;
        const markedCells = progress.markedCells.filter(index => index !== itemIndex);

        await api.deleteCellDetails(userId, itemIndex);
        updateCard(userId, { progress: await api.updateProgress(userId, { markedCells }) });
    }

    async function resetProgress() {
        updateCard(card.userId, { progress: await api.resetProgress(card.userId) });
    }

    async function animateSwap(userId, items, a, b, speed) {
        const isShown = () => shownUserId.current === userId;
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
        flushSync(() => setCard(current => (
            current.userId === userId ? { ...current, data: { ...current.data, items: next } } : current
        )));
        animations.forEach(animation => animation.cancel());

        await sleep(100 / speed);
        return next;
    }

    // Shuffle with an animation. This uses up the card's one randomization.
    async function shuffleCard() {
        if (isShuffling.current) return;
        const { userId } = card;
        isShuffling.current = true;
        setShuffling(true);
        try {
            const data = await api.getBingoData(userId);
            let { items } = data;

            for (let swap = 0; swap < SWAP_COUNT; swap++) {
                const a = Math.floor(Math.random() * ITEM_COUNT);
                const b = (a + 1 + Math.floor(Math.random() * (ITEM_COUNT - 1))) % ITEM_COUNT;
                // Speeds up from 1x to 5x
                items = await animateSwap(userId, items, a, b, 1 + (swap / SWAP_COUNT) * 4);
            }

            await api.updateBingoData(userId, { ...data, items });
            await api.resetProgress(userId);
            updateCard(userId, { data: { ...data, items }, progress: await api.markRandomized(userId) });
        } catch (error) {
            console.error('Error randomizing card:', error);
            alert('Failed to randomize the card. Please try again.');
            if (shownUserId.current === userId) await loadCard(userId);
        } finally {
            isShuffling.current = false;
            setShuffling(false);
        }
    }

    // Shuffle without the animation, for developer mode
    async function shuffleInstantly() {
        const { userId } = card;
        const data = await api.getBingoData(userId);
        let { items } = data;
        for (let i = items.length - 1; i > 0; i--) {
            items = swapped(items, i, Math.floor(Math.random() * (i + 1)));
        }

        await api.updateBingoData(userId, { ...data, items });
        updateCard(userId, { data: { ...data, items }, progress: await api.resetProgress(userId) });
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
