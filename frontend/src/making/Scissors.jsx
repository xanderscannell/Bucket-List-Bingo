import styles from './Shuffle.module.css';

// Points right, with the blades meeting in the middle of the box
export default function Scissors({ ref }) {
    return (
        <div ref={ref} className={styles.scissors} aria-hidden="true">
            <svg viewBox="-60 -40 100 80">
                {[1, -1].map(side => (
                    <g key={side} className={side === 1 ? styles.bladeDown : styles.bladeUp}>
                        <g transform={`scale(1 ${side})`}>
                            <path className={styles.steel} d="M-8 -5 36 -1 36 1 -8 5Z" />
                            <path className={styles.handle} d="M-6 4 -24 -8C-30 -26 -56 -24 -55 -11 -54 2 -34 4 -24 -2Z" />
                            <circle className={styles.hole} cx="-42" cy="-11" r="6" />
                        </g>
                    </g>
                ))}
                <circle className={styles.pin} r="3" />
            </svg>
        </div>
    );
}
