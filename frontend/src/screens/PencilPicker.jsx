import { PENCILS, pencilStyle } from '../pencils.js';
import { setLook, useIsScratch } from '../theme.js';
import styles from './PencilPicker.module.css';

// Six pencils, and a toothpick that turns the app into scratch art on this device.
// onChange is called when another pencil is picked.
export default function PencilPicker({ value, onChange }) {
    const isScratch = useIsScratch();

    function pickPencil(name) {
        setLook('paper');
        if (name !== value) onChange(name);
    }

    return (
        <fieldset className={styles.pencils}>
            <legend className="visually-hidden">Your pencil</legend>
            {Object.keys(PENCILS).map(name => (
                <label key={name} className={styles.pencil} style={pencilStyle(name)}>
                    <input type="radio" name="pencil" checked={!isScratch && value === name} onChange={() => pickPencil(name)} />
                    <svg viewBox="0 0 34 120" aria-hidden="true">
                        <path className={styles.wood} d="M3 44 17 6 31 44Z" />
                        <path className={styles.color} d="M12 20 17 6 22 20Q17 23 12 20Z" />
                        <path className={styles.color} d="M3 44Q7.500 38 12 44Q17 38 22 44Q26.500 38 31 44V124H3Z" />
                        <path className={styles.edge} d="M12 44V124M22 44V124" />
                    </svg>
                    <span className="visually-hidden">{name}</span>
                </label>
            ))}
            <label className={styles.pencil} title="Toothpick: scratch art, on this device">
                <input type="radio" name="pencil" checked={isScratch} onChange={() => setLook('scratch')} />
                <svg viewBox="0 0 34 120" aria-hidden="true">
                    <path className={styles.toothpick} d="M17 5 21.500 34V124H12.500V34Z" />
                    <path className={styles.edge} d="M16 40V70M18.500 58V96" />
                </svg>
                <span className="visually-hidden">Toothpick: scratch art, a dark look on this device</span>
            </label>
        </fieldset>
    );
}
