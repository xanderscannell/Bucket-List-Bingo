import { useLayoutEffect } from 'react';
import { prefersReducedMotion } from '../useMedia.js';

// The browser's view transitions could do this, but they blend two pictures of the
// whole window in every frame. Without a fast graphics card that is about 25 frames
// a second. Moving one element is always smooth.

const TIME = 380;
const SAME_MOMENT = 100; // ms between leaving one place and showing up in another

// Where each thing was when it was last taken off the screen, by its id
const left = new Map();

// Moves a piece of paper from where it was on the last screen to where it is on
// this one: a small card that is opened becomes the full sheet, and the other way
// round. Both use the same id. The element must be a stacking context of its own,
// and has `data-flying` on the way.
export function useFlight(element, id) {
    useLayoutEffect(() => {
        const paper = element.current;
        if (!id || !paper) return;
        const from = left.get(id);
        const isComing = from && performance.now() - from.time < SAME_MOMENT && !prefersReducedMotion();
        let animation = null;
        let isWaiting = Boolean(isComing);
        // Just before it is first shown, when the page has been scrolled to its place
        const frame = isComing && requestAnimationFrame(() => {
            const to = paper.getBoundingClientRect();
            isWaiting = false;
            if (from.width === to.width) return;
            paper.dataset.flying = '';
            animation = paper.animate(
                [
                    { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})` },
                    { transform: 'none' }
                ].map(frame => ({ ...frame, transformOrigin: '0 0' })),
                { duration: TIME, easing: 'cubic-bezier(0.4, 0, 0.15, 1)' }
            );
            animation.finished.then(() => { delete paper.dataset.flying; }, () => {});
        });
        return () => {
            cancelAnimationFrame(frame);
            // React's strict mode takes everything off and puts it back. Before it has
            // set off, it still has to come from the last screen. After that, it goes
            // on from where it got to.
            if (isWaiting) return;
            const { x, y, width } = paper.getBoundingClientRect();
            left.set(id, { x, y, width, time: performance.now() });
            animation?.cancel();
            delete paper.dataset.flying;
        };
    }, [element, id]);
}
