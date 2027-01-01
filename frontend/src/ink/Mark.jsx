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

// Draws strokes one after another when `drawn` turns on, and rubs them out in
// reverse when it turns off. A mark that is drawn from the start just appears.
// `ink` is 'print' or 'hand', see inks.js.
// `fixed` is for a mark that never changes, which is a lot less work to show.
// It covers its nearest positioned parent. `firm` is a hard-pressed pencil, for
// lines, which show less of the paper than shading does.
export default memo(function Mark({
    strokes: allStrokes, fixed = false, width, height, drawn = true, duration = 600, delay = 0, firm = false, ink = 'print', className = ''
}) {
    // Until it is first drawn a mark has no strokes at all, as a card has hundreds
    const wasDrawn = useRef(drawn);
    // Drawn from the start, and not touched since: nothing to animate
    const isStill = useRef(drawn);
    wasDrawn.current ||= drawn;
    isStill.current &&= drawn;

    const strokes = useMemo(() => (fixed ? flatten(allStrokes) : allStrokes), [fixed, allStrokes]);
    const starts = useMemo(() => pace(strokes), [strokes]);
    const ms = (part, total) => `${(part * total).toFixed(1)}ms`;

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
                    className={!fixed && stroke.at === undefined && (starts[i + 1] - starts[i]) * duration > GROWS ? 'mark-grows' : undefined}
                    key={i}
                    d={stroke.d}
                    strokeWidth={stroke.width}
                    pathLength={1}
                    style={fixed ? { opacity: stroke.opacity, transition: 'none' } : {
                        '--opacity': stroke.opacity,
                        '--draw': `${(delay + starts[i] * duration).toFixed(1)}ms`,
                        '--draw-time': ms(starts[i + 1] - starts[i], duration),
                        '--rub': ms(1 - starts[i + 1], duration / 3),
                        '--rub-time': ms(starts[i + 1] - starts[i], duration / 3)
                    }}
                />
            ))}
        </svg>
    );
});
