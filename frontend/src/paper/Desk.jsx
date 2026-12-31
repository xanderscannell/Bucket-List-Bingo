import { pencil, pencilStyle } from '../pencils.js';
import styles from './Desk.module.css';

// The whole page: a desk in a player's color, with one sheet of paper on it
export default function Desk({ color, children }) {
    return (
        <main className={styles.desk} style={pencilStyle(color)}>
            <meta name="theme-color" content={pencil(color).color} />
            <div className={styles.sheet}>{children}</div>
        </main>
    );
}
