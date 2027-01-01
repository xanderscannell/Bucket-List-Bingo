import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import SquareSlip from '../screens/SquareSlip.jsx';
import { useIsScratch } from '../theme.js';
import Button from '../ui/Button.jsx';
import styles from './Board.module.css';
import { cork } from './cork.js';
import { feedOf } from './feed.js';
import Polaroid, { Tack } from './Polaroid.jsx';

const A_FEW = 12; // fills its rows, with two, three or four beside each other

// A corkboard with everything that was done in these cards. `canEdit` tells
// whether this device may change a player's card.
export default function Board({ cards, canEdit }) {
    const look = useIsScratch() ? 'scratch' : 'paper';
    const feed = useMemo(() => feedOf(cards), [cards]);
    const [count, setCount] = useState(A_FEW);
    const navigate = useNavigate();
    const location = useLocation();
    const [params, setParams] = useSearchParams();

    // The story that is open is in the address, so that Back closes it
    const openId = params.get('story');
    const open = openId ? feed.find(entry => entry.id === openId) : undefined;
    const openStory = useCallback(
        (entry) => navigate(`?story=${entry.id}`, { state: { fromBoard: true }, preventScrollReset: true }),
        [navigate]
    );
    const closeStory = () => (
        location.state?.fromBoard ? navigate(-1) : setParams({}, { replace: true, preventScrollReset: true })
    );

    // Its texture is only made when there is a board to see
    const [texture, setTexture] = useState(null);
    useEffect(() => setTexture(cork(look)), [look]);

    return (
        <section className={styles.board} style={{ backgroundImage: texture }}>
            <h2 className="visually-hidden">What everyone has done</h2>
            {feed.length === 0 ? (
                <p className={styles.note}>Nothing up here yet. Finish a square and it gets pinned to the board.<Tack /></p>
            ) : (
                <ul className={styles.polaroids}>
                    {feed.slice(0, count).map(entry => <Polaroid key={entry.id} entry={entry} onOpen={openStory} />)}
                </ul>
            )}
            {feed.length > count && (
                <div className={styles.more}><Button onClick={() => setCount(count + A_FEW)}>Show more</Button></div>
            )}
            {open && (
                <SquareSlip
                    key={open.id}
                    card={open.card}
                    index={open.index}
                    who={open.card.userName}
                    canEdit={canEdit(open.card.userId)}
                    origin={() => document.querySelector(`[data-entry="${open.id}"]`)}
                    onClosed={closeStory}
                />
            )}
        </section>
    );
}
