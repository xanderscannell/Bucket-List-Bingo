import { useLayoutEffect, useState } from 'react';

// The letters themselves fill about this much of the height of a line's box
const LETTERS = 0.66;

// Where the words are in one square, a box for each line, in a square that is
// 100 wide and `height` high
function measure(square, height) {
    const text = square.querySelector('[data-words]');
    const outer = square.getBoundingClientRect();
    const visible = text.getBoundingClientRect(); // long texts are cut off
    const range = document.createRange();
    range.selectNodeContents(text);
    const scale = 100 / outer.width;
    return [...range.getClientRects()]
        .filter(line => line.width > 0 && line.top + line.height / 2 < visible.bottom)
        .map(line => ({
            x: Math.round((line.left - outer.left) * scale),
            y: Math.round(((line.top + line.height * (1 - LETTERS) / 2) - outer.top) * (height / outer.height)),
            w: Math.round(line.width * scale),
            h: Math.round(line.height * LETTERS * (height / outer.height))
        }));
}

// Where the words of a card were last, for when it is opened again. The width of
// the window goes with it, as that decides the layout.
const known = new WeakMap();

function recall(items, height) {
    const last = items && known.get(items);
    return last?.height === height && last.width === window.innerWidth ? last.boxes : {};
}

// The words in all squares, by the squares' data-square. Measured again when
// they are laid out differently.
export function useWordBoxes(card, items, height) {
    const [boxes, setBoxes] = useState(() => recall(items, height));

    useLayoutEffect(() => {
        if (!items) return;
        let isCurrent = true;
        function measureAll() {
            if (!isCurrent || !card.current) return;
            setBoxes(current => {
                const next = {};
                for (const square of card.current.querySelectorAll('[data-square]')) {
                    const key = square.dataset.square;
                    const measured = measure(square, height);
                    // The same object if nothing moved, so that nothing is drawn again
                    next[key] = JSON.stringify(measured) === JSON.stringify(current[key]) ? current[key] : measured;
                }
                const isSame = Object.keys(next).every(key => next[key] === current[key]);
                return isSame ? current : next;
            });
        }
        measureAll();
        document.fonts.ready.then(measureAll);
        const observer = new ResizeObserver(measureAll);
        observer.observe(card.current);
        return () => {
            isCurrent = false;
            observer.disconnect();
        };
    }, [items, height]);

    useLayoutEffect(() => {
        if (items) known.set(items, { boxes, height, width: window.innerWidth });
    }, [items, boxes, height]);

    return boxes;
}
