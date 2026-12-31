import styles from './Button.module.css';

// kind: 'pencil' for the one action that adds color, 'plain' for the rest, 'quiet' for a text button
export default function Button({ kind = 'plain', className = '', ...props }) {
    return <button type="button" className={`${styles.button} ${styles[kind]} ${className}`} {...props} />;
}
