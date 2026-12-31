import { PENCILS, pencilStyle } from '../pencils.js';
import styles from './PencilPicker.module.css';

export default function PencilPicker({ value, onChange }) {
    return (
        <fieldset className={styles.pencils}>
            <legend className="visually-hidden">Your pencil</legend>
            {Object.keys(PENCILS).map(name => (
                <label key={name} className={styles.pencil} style={pencilStyle(name)}>
                    <input type="radio" name="pencil" checked={value === name} onChange={() => onChange(name)} />
                    <svg viewBox="0 0 34 120" aria-hidden="true">
                        <path className={styles.wood} d="M3 44 17 6 31 44Z" />
                        <path className={styles.color} d="M12 20 17 6 22 20Q17 23 12 20Z" />
                        <path className={styles.color} d="M3 44Q7.500 38 12 44Q17 38 22 44Q26.500 38 31 44V124H3Z" />
                        <path className={styles.edge} d="M12 44V124M22 44V124" />
                    </svg>
                    <span className="visually-hidden">{name}</span>
                </label>
            ))}
        </fieldset>
    );
}
