import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toPosition } from '../bingo.js';
import Foil from '../scratch/Foil.jsx';
import Button from '../ui/Button.jsx';
import { prefersReducedMotion } from '../useMedia.js';
import { pickIdea } from './ideas.js';
import { listLines, nextEmpty, spread } from './writing.js';
import styles from './WritingSlip.module.css';

const MAX_LENGTH = 200;
const FRAME = 1000 / 12;

// A piece of paper under one square, to write its words on. It stays the same
// element while it moves from square to square, so that a phone keeps its
// keyboard open.
export default function WritingSlip({ items, index, onWrite, onMove, onClose }) {
    const field = useRef(null);
    // What is typed, which can end in a space. The server trims what it saves.
    const [typed, setTyped] = useState({ index, text: items[index] });
    const penciling = useRef(null);
    const text = typed.index === index ? typed.text : items[index];
    const position = toPosition(index);
    const next = nextEmpty(items, index);

    useLayoutEffect(() => {
        field.current.focus({ preventScroll: true });
        field.current.select();
        const square = document.querySelector(`[data-square="${index}"]`);
        // On a touch screen the keyboard covers the lower half
        const isTouch = window.matchMedia('(pointer: coarse)').matches;
        square.scrollIntoView({
            block: isTouch ? 'start' : 'nearest',
            behavior: prefersReducedMotion() ? 'auto' : 'smooth'
        });
        return () => clearInterval(penciling.current);
    }, [index]);

    useEffect(() => () => clearInterval(penciling.current), []);

    function write(value) {
        setTyped({ index, text: value });
        onWrite(items.with(index, value));
    }

    function moveOn() {
        clearInterval(penciling.current);
        if (next === null) onClose();
        else onMove(next);
    }

    // Pencils an idea in, a few letters at a time
    function giveIdea() {
        clearInterval(penciling.current);
        const idea = pickIdea(items);
        if (!idea) return;
        onWrite(items.with(index, idea));
        if (prefersReducedMotion()) {
            setTyped({ index, text: idea });
            return;
        }
        let shown = 0;
        penciling.current = setInterval(() => {
            shown = Math.min(idea.length, shown + 3);
            setTyped({ index, text: idea.slice(0, shown) });
            if (shown === idea.length) clearInterval(penciling.current);
        }, FRAME);
    }

    function handleKey(event) {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            moveOn();
        }
        if (event.key === 'Escape') onClose();
    }

    function handlePaste(event) {
        const lines = listLines(event.clipboardData.getData('text'));
        if (lines.length < 2) return;
        event.preventDefault();
        const filled = spread(items, index, lines, MAX_LENGTH);
        setTyped({ index, text: filled[index] });
        onWrite(filled);
    }

    // Buttons would take the focus, and with it a phone's keyboard
    const keepFocus = (event) => event.preventDefault();

    return (
        <div
            className={styles.slip}
            data-writing
            style={{ '--column': position % 5, '--row': Math.floor(position / 5) }}
        >
            <textarea
                ref={field}
                className={styles.field}
                aria-label={`Square ${index + 1} of ${items.length}`}
                rows={3}
                maxLength={MAX_LENGTH}
                enterKeyHint={next === null ? 'done' : 'next'}
                value={text}
                onChange={event => {
                    clearInterval(penciling.current);
                    // Some phone keyboards put in a line break instead of sending Enter
                    write(event.target.value.replace(/\n/g, ' '));
                }}
                onKeyDown={handleKey}
                onPaste={handlePaste}
                onBlur={event => {
                    if (!event.relatedTarget?.closest('[data-writing]') && document.hasFocus()) onClose();
                }}
            />
            <div className={styles.actions}>
                <Button kind="quiet" onMouseDown={keepFocus} onClick={giveIdea}>
                    {text ? 'Another idea' : 'Give me an idea'}
                </Button>
                <Button onMouseDown={keepFocus} onClick={moveOn}>{next === null ? 'Done' : 'Next'}</Button>
            </div>
            <Foil />
        </div>
    );
}
