import { useEffect, useRef } from 'react';
import { useIsScratch } from '../theme.js';
import { prefersReducedMotion } from '../useMedia.js';
import styles from './Foil.module.css';

// The rainbow under the black coating. It goes over a piece of paper and
// multiplies with it: what is white (scratched off) turns to foil, and what is
// black stays black. The paper around it needs `isolation: isolate`. Things that
// must keep their own colors, such as photos, go above it with a z-index.
export default function Foil({ fixed = false }) {
    const isScratch = useIsScratch();
    const rainbow = useRef(null);
    const glitter = useRef(null);

    // Tilting foil makes it glint. Here the pointer does the tilting.
    useEffect(() => {
        if (!isScratch || prefersReducedMotion()) return;
        let frame = null;
        function tilt(event) {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const x = (event.clientX / window.innerWidth - 0.5) * 2;
                const y = (event.clientY / window.innerHeight - 0.5) * 2;
                if (rainbow.current) rainbow.current.style.transform = `translate(${x * 55}px, ${y * 55}px)`;
                if (glitter.current) glitter.current.style.transform = `translate(${x * -14}px, ${y * -14}px)`;
            });
        }
        window.addEventListener('pointermove', tilt, { passive: true });
        return () => {
            window.removeEventListener('pointermove', tilt);
            cancelAnimationFrame(frame);
        };
    }, [isScratch]);

    if (!isScratch) return null;
    return (
        <div className={`${styles.foil} ${fixed ? styles.fixed : ''}`} aria-hidden="true">
            <div ref={rainbow} className={styles.rainbow} />
            <div ref={glitter} className={styles.glitter} />
        </div>
    );
}
