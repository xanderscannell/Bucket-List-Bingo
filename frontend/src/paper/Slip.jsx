import { useEffect, useImperativeHandle, useRef } from 'react';
import Foil from '../scratch/Foil.jsx';
import { prefersReducedMotion } from '../useMedia.js';
import styles from './Slip.module.css';

// Moves the slip between its place and the thing it was picked up from
function move(dialog, origin, direction) {
    const start = origin?.getBoundingClientRect();
    const end = dialog.getBoundingClientRect();
    const away = { opacity: 0 };
    if (start && !prefersReducedMotion()) {
        const x = start.left + start.width / 2 - (end.left + end.width / 2);
        const y = start.top + start.height / 2 - (end.top + end.height / 2);
        away.transform = `translate(${x}px, ${y}px) scale(${start.width / end.width})`;
    }
    const opening = direction === 'open';
    const frames = opening ? [away, { opacity: 1, offset: 0.35 }, {}] : [{}, away];
    const options = { duration: opening ? 340 : 200, easing: 'ease-out', fill: opening ? 'none' : 'forwards' };
    const style = getComputedStyle(dialog);
    options.easing = style.getPropertyValue(opening ? '--lift' : '--settle').trim() || 'ease-out';
    return dialog.animate(frames, options);
}

// A piece of paper picked up off the card. `origin` returns the element it came
// from. onAskClose is called for Escape and clicks outside; ref.close() puts the
// slip back and resolves once it is down.
export default function Slip({ ref, label, origin, onAskClose, className = '', children }) {
    const dialog = useRef(null);

    useEffect(() => {
        const element = dialog.current;
        element.showModal();
        // Not the first field: on a phone that opens the keyboard over the slip
        element.querySelector('[data-focus]')?.focus();
        const animation = move(element, origin?.(), 'open');
        return () => {
            animation.cancel();
            element.close();
        };
    }, []);

    useImperativeHandle(ref, () => ({
        close: () => move(dialog.current, origin?.(), 'close').finished.catch(() => {})
    }));

    return (
        <dialog
            ref={dialog}
            className={`${styles.slip} ${className}`}
            aria-label={label}
            onCancel={event => {
                // A file picker inside the slip also sends this when it is closed
                if (event.target !== dialog.current) return;
                event.preventDefault();
                onAskClose();
            }}
            onMouseDown={event => { if (event.target === dialog.current) onAskClose(); }}
        >
            <div className={styles.content}>
                {children}
                <Foil />
            </div>
        </dialog>
    );
}
