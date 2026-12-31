import '../inks.js';
import styles from './Button.module.css';

// kind: 'hand' for the main action, which is in hand ink, 'plain' for the rest, 'quiet' for a text button
export default function Button({ kind = 'plain', className = '', ...props }) {
    return <button type="button" className={`${styles.button} ${styles[kind]} ${kind === 'hand' ? 'fill-hand' : ''} ${className}`} {...props} />;
}
