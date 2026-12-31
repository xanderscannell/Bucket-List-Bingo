import { memo, useRef } from 'react';
import './ink.css';

// Hand-drawn animation runs at about 12 drawings a second
const FRAME = 1000 / 12;
// Room around the box for strokes that run over the edge. The mask would cut them off.
const BLEED = 20;

// Draws strokes one after another when `drawn` turns on, and rubs them out in
// reverse when it turns off. A mark that is drawn from the start just appears.
// `ink` is 'print' or 'hand', see inks.js.
// It covers its nearest positioned parent. `firm` is a hard-pressed pencil, for
// lines, which show less of the paper than shading does.
export default memo(function Mark({
    strokes, width, height, drawn = true, duration = 600, delay = 0, stepped = true, firm = false, ink = 'print', className = ''
}) {
    // Until it is first drawn a mark has no strokes at all, as a card has hundreds
    const wasDrawn = useRef(drawn);
    // Drawn from the start, and not touched since: nothing to animate
    const isStill = useRef(drawn);
    wasDrawn.current ||= drawn;
    isStill.current &&= drawn;

    function startOf(index, total) {
        const time = (index / strokes.length) * total;
        return Math.round(stepped ? Math.floor(time / FRAME) * FRAME : time);
    }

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
        >
            {wasDrawn.current && strokes.map((stroke, i) => (
                <path
                    key={i}
                    d={stroke.d}
                    strokeWidth={stroke.width}
                    style={{
                        '--opacity': stroke.opacity,
                        '--draw': `${delay + startOf(i, duration)}ms`,
                        '--rub': `${startOf(strokes.length - 1 - i, duration / 3)}ms`
                    }}
                />
            ))}
        </svg>
    );
});
