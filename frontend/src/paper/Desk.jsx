import { useRef } from 'react';
import { DARK_DESK, pencil, pencilStyle } from '../pencils.js';
import Foil from '../scratch/Foil.jsx';
import { useIsScratch } from '../theme.js';
import styles from './Desk.module.css';
import { useFlight } from './useFlight.js';

const STRIPE = 84;

function stripes(colors) {
    const bands = colors.map((color, i) => `${pencil(color).color} ${i * STRIPE}px ${(i + 1) * STRIPE}px`);
    return `repeating-linear-gradient(118deg, ${bands.join(', ')})`;
}

// The whole page: a desk in a player's color, with one sheet of paper on it.
// The desk is striped if there are more `colors`. `loose` is what else is on it,
// below the sheet. `flightId` is for moving the sheet from one screen to the next,
// see useFlight.js.
export default function Desk({ color, colors = [color], flightId, loose, children }) {
    const isScratch = useIsScratch();
    const sheet = useRef(null);
    useFlight(sheet, flightId);
    const style = { ...pencilStyle(colors[0]), ...(colors.length > 1 && { '--desk': stripes(colors) }) };
    return (
        <main className={styles.desk} style={isScratch ? undefined : style}>
            <meta name="theme-color" content={isScratch ? DARK_DESK : pencil(colors[0]).color} />
            <div ref={sheet} className={styles.sheet} data-sheet style={{ viewTransitionName: flightId && 'open-card' }}>
                <Foil />
                {children}
            </div>
            {loose}
        </main>
    );
}
