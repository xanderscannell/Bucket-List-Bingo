import { useRef, useState } from 'react';
import { Link, useOutletContext, useParams, useViewTransitionState } from 'react-router';
import { ITEM_COUNT } from '../bingo.js';
import Board from '../board/Board.jsx';
import { useCards, useUsers } from '../data/queries.js';
import { INK } from '../inks.js';
import Lettering from '../lettering/Lettering.jsx';
import Desk from '../paper/Desk.jsx';
import { pencilStyle } from '../pencils.js';
import Message from '../screens/Message.jsx';
import { useIsScratch } from '../theme.js';
import Button from '../ui/Button.jsx';
import { defaultYear } from '../years.js';
import styles from './EveryoneScreen.module.css';
import Invite from './Invite.jsx';
import PlayerSlip from './PlayerSlip.jsx';
import Runner from './Runner.jsx';
import SmallCard from './SmallCard.jsx';
import { nameSeed } from './usePrepareEveryone.js';
import { latestItem, leadingColors, standings } from './standings.js';

function scoreOf({ stage, done, bingos }) {
    if (stage !== 'play') return null;
    return (
        <>
            {done}<span className="visually-hidden"> of {ITEM_COUNT} done</span>
            {bingos > 0 && `, ${bingos} bingo${bingos > 1 ? 's' : ''}`}
        </>
    );
}

function newsOf({ stage, card, done }) {
    if (stage === 'none') return 'No card yet';
    if (stage === 'writing') {
        const written = card.items.filter(item => item.trim()).length;
        return written === ITEM_COUNT ? 'Ready to shuffle' : `Still writing: ${written} of ${ITEM_COUNT}`;
    }
    if (done === 0) return 'Nothing yet';
    const latest = latestItem(card);
    return latest && <>Last: <span className={styles.item}>{latest}</span></>;
}

// `user` is only given while managing players
function Row({ row, year, user }) {
    const { id, name, color, card } = row;
    const to = `/cards/${id}/${year}`;
    const isOpening = useViewTransitionState(to);
    const isScratch = useIsScratch();
    const news = newsOf(row);
    const element = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const longestWord = Math.max(...name.split(' ').map(word => word.length));
    return (
        <li ref={element} className={styles.player} style={isScratch ? undefined : pencilStyle(color)}>
            <Link to={to} className={styles.row} viewTransition>
                {card ? <SmallCard card={card} isOpening={isOpening} /> : <div className={styles.noCard} />}
                <div className={styles.text}>
                    <div className={styles.line}>
                        <span className={styles.name} style={{ '--letters': Math.max(longestWord, 10) }}>
                            <Lettering fixed seed={nameSeed(id)} ink={INK.name} tool={isScratch ? 'toothpick' : color}>{name}</Lettering>
                        </span>
                        <span className={styles.score}>{scoreOf(row)}</span>
                    </div>
                    {card?.randomized && <Runner card={card} />}
                    {(news || user) && <p className={`${styles.news} ${user ? styles.besideButton : ''}`}>{news}</p>}
                </div>
            </Link>
            {user && (
                <Button kind="quiet" className={styles.manage} aria-label={`Manage ${name}`} onClick={() => setIsOpen(true)}>
                    Manage
                </Button>
            )}
            {user && isOpen && <PlayerSlip user={user} origin={() => element.current} onClosed={() => setIsOpen(false)} />}
        </li>
    );
}

// How everyone is doing this year, as a race between their pencils
export default function EveryoneScreen() {
    const { user: me, isAdmin } = useOutletContext();
    const params = useParams();
    const users = useUsers();
    const [isManaging, setIsManaging] = useState(false); // shows the buttons for it
    const years = [...new Set(users.data?.flatMap(user => user.years))].sort();
    const latestYear = users.data && (defaultYear(years) ?? new Date().getFullYear());
    const year = Number(params.year) || latestYear;
    const cards = useCards(year);


    const failed = [users, cards].find(query => query.error && !query.data);
    if (failed) {
        return (
            <Message title="Can’t load the cards">
                <p>Check your connection, then try again.</p>
                <Button onClick={() => { users.refetch(); cards.refetch(); }}>Try again</Button>
            </Message>
        );
    }

    // Players without a card aren't missing from a year that is over
    const isOver = year < new Date().getFullYear() && year !== latestYear;
    const rows = users.data && cards.data ? standings(cards.data, isOver ? [] : users.data) : null;
    const colors = leadingColors(rows ?? []);
    const title = year ? `Everyone’s ${year}` : 'Everyone';
    return (
        <Desk colors={colors.length ? colors : undefined} loose={rows?.length > 0 && <Board cards={cards.data} canEdit={userId => isAdmin || userId === me.id} />}>
            <title>{title}</title>
            <header className={styles.header}>
                <h1>{title}</h1>
                {years.some(other => other !== year) && (
                    <nav className={styles.years} aria-label="Other years">
                        {years.filter(other => other !== year).map(other => <Link key={other} to={`/everyone/${other}`}>{other}</Link>)}
                    </nav>
                )}
            </header>
            {rows?.length === 0 && <p className={styles.empty}>Nobody had a card for {year}.</p>}
            {rows && (
                <ol className={styles.race}>
                    {rows.map(row => (
                        <Row
                            key={`${row.id}-${year}`}
                            row={row}
                            year={year}
                            user={isManaging && row.id !== me.id ? users.data.find(user => user.id === row.id) : undefined}
                        />
                    ))}
                </ol>
            )}
            {rows && isAdmin && !isOver && (
                <>
                    <Invite />
                    <Button kind="quiet" className={styles.managing} aria-pressed={isManaging} onClick={() => setIsManaging(!isManaging)}>
                        {isManaging ? 'Done managing' : 'Manage players'}
                    </Button>
                </>
            )}
        </Desk>
    );
}
