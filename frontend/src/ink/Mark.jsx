import { memo, useMemo, useRef } from 'react';
import './ink.css';
import { flatten, pace } from './marks.js';

// A stroke that takes longer than this, such as a ruled line, grows along its
// length. Those of marks that set their own times don't. The short ones are
// shown whole: dozens of them a second make one smooth movement, and seeing each go
// back and forth would only make it restless.
const GROWS = 40;
// Room around the box for strokes that run over the edge. The mask would cut them off.
const BLEED = 20;

// The strokes as SVG, which the browser reads at once. Hundreds of React elements
// take so long that opening a card would freeze the app for a moment.
function toPaths(strokes, { duration, delay, fixed }) {
    if (fixed) {
        return flatten(strokes).map(({ d, width, opacity }) => (
            `<path d="${d}" stroke-width="${width}" style="opacity:${opacity};transition:none"/>`
        )).join('');
    }
    const starts = pace(strokes);
    const ms = (time) => `${time.toFixed(1)}ms`;
    return strokes.map(({ d, width, opacity, at }, i) => {
        const part = starts[i + 1] - starts[i];
        const grows = at === undefined && part * duration > GROWS;
        const style = `--opacity:${opacity};--draw:${ms(delay + starts[i] * duration)};--rub:${ms((1 - starts[i + 1]) * duration / 3)}`;
        const growth = `;--draw-time:${ms(part * duration)};--rub-time:${ms(part * duration / 3)}`;
        return `<path d="${d}" stroke-width="${width}" ${grows ? 'class="mark-grows" pathLength="1" ' : ''}style="${style}${grows ? growth : ''}"/>`;
    }).join('');
}

// Draws strokes one after another when `drawn` turns on, and rubs them out in
// reverse when it turns off. A mark that is drawn from the start just appears.
// `ink` is 'print' or 'hand', see inks.js.
// `fixed` is for a mark that never changes, which is a lot less work to show.
// It covers its nearest positioned parent. `firm` is a hard-pressed pencil, for
// lines, which show less of the paper than shading does.
export default memo(function Mark({
    strokes, fixed = false, width, height, drawn = true, duration = 600, delay = 0, firm = false, ink = 'print', className = ''
}) {
    // Until it is first drawn a mark has no strokes at all, as a card has hundreds
    const wasDrawn = useRef(drawn);
    // Drawn from the start, and not touched since: nothing to animate
    const isStill = useRef(drawn);
    // The same mark in another shape, such as when a phone is turned, isn't drawn again
    const shape = useRef(strokes);
    if (shape.current !== strokes) {
        shape.current = strokes;
        if (drawn && wasDrawn.current) isStill.current = true;
    }
    wasDrawn.current ||= drawn;
    isStill.current &&= drawn;

    const isNeeded = wasDrawn.current;
    const paths = useMemo(
        () => ({ __html: isNeeded ? toPaths(strokes, { duration, delay, fixed }) : '' }),
        [isNeeded, strokes, duration, delay, fixed]
    );

    // Even an empty mark has a mask for the browser to work through
    if (!isNeeded) return null;
    return (
        <svg
            className={`mark ${drawn ? 'mark-drawn' : ''} ${firm ? 'mark-firm' : ''} mark-${ink} ${isStill.current ? 'mark-still' : ''} ${className}`}
            viewBox={`${-BLEED} ${-BLEED} ${width + BLEED * 2} ${height + BLEED * 2}`}
            style={{
                inset: `${(-BLEED / height) * 100}% ${(-BLEED / width) * 100}%`,
                width: `${(1 + (BLEED * 2) / width) * 100}%`,
                height: `${(1 + (BLEED * 2) / height) * 100}%`
            }}
            aria-hidden="true"
            dangerouslySetInnerHTML={paths}
        />
    );
});
