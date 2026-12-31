import { DARK_DESK, pencil, pencilStyle } from '../pencils.js';
import Foil from '../scratch/Foil.jsx';
import { useIsScratch } from '../theme.js';
import styles from './Desk.module.css';

// The whole page: a desk in a player's color, with one sheet of paper on it
export default function Desk({ color, children }) {
    const isScratch = useIsScratch();
    return (
        <main className={styles.desk} style={isScratch ? undefined : pencilStyle(color)}>
            <meta name="theme-color" content={isScratch ? DARK_DESK : pencil(color).color} />
            <div className={styles.sheet}>
                <Foil />
                {children}
            </div>
        </main>
    );
}
