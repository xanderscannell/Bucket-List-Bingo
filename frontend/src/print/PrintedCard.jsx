import { createPortal } from 'react-dom';
import { INK, inkClass } from '../inks.js';
import Lettering from '../lettering/Lettering.jsx';
import { pencilStyle } from '../pencils.js';
import Card from '../screens/Card.jsx';
import Tally from '../screens/Tally.jsx';
import { AlwaysPaper } from '../theme.js';
import styles from './PrintedCard.module.css';

const never = () => false;

// A card as it comes out of the printer. On screen it is there too, but out of
// sight, so that it has been laid out when it is needed. Without `colored` nothing
// is done yet, for doing it by hand.
export default function PrintedCard({ card, colored }) {
    const seed = `${card.userId}-${card.year}`;
    const shown = colored ? card : { ...card, markedCells: [], randomized: false };
    const name = `${card.userName}’s`;
    const letters = Math.max(10, `${name} ${card.year}`.length);
    return createPortal(
        <AlwaysPaper>
            <div className={styles.page} style={pencilStyle(card.color)} data-printed aria-hidden="true" inert>
                <div className={styles.header}>
                    <p className={styles.title} style={{ '--letters': letters }}>
                        <Lettering fixed seed={seed} ink={INK.name} tool="pencil">{name}</Lettering>{' '}
                        <span className={inkClass('year')}>{card.year}</span>
                    </p>
                    {colored && <Tally seed={seed} count={card.markedCells.length} />}
                </div>
                <Card seed={seed} card={shown} squareHeight={116} canOpen={never} />
            </div>
        </AlwaysPaper>,
        document.body
    );
}
