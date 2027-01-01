import { useCallback, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router';
import { ITEM_COUNT } from '../bingo.js';
import { useCard, useChangePencil, useUser } from '../data/queries.js';
import { INK, inkClass } from '../inks.js';
import Lettering from '../lettering/Lettering.jsx';
import Maker from '../making/Maker.jsx';
import { useDraft } from '../making/useDraft.js';
import PrintCard from '../print/PrintCard.jsx';
import Desk from '../paper/Desk.jsx';
import Button from '../ui/Button.jsx';
import { creatableYears } from '../years.js';
import styles from './CardScreen.module.css';
import { useIsScratch } from '../theme.js';
import Message from './Message.jsx';
import PencilPicker from './PencilPicker.jsx';
import StartOver from './StartOver.jsx';
import SquareSlip from './SquareSlip.jsx';
import Tally from './Tally.jsx';
import ThisDevice from './ThisDevice.jsx';

// How many letters wide the title counts as. Its longest word has to fit on a line.
function titleWidth(title) {
    const longestWord = Math.max(...title.split(' ').map(word => word.length));
    return Math.max(10, Math.min(title.length, 15), longestWord);
}

function OtherYears({ user, year, canEdit }) {
    const others = user?.years.filter(other => other !== year) ?? [];
    const startable = user && canEdit
        ? creatableYears().filter(other => other !== year && !user.years.includes(other))
        : [];
    if (others.length + startable.length === 0) return null;
    return (
        <nav className={styles.years} aria-label="Other years">
            {others.map(other => <Link key={other} to={`/cards/${user.id}/${other}`}>{other}</Link>)}
            {startable.map(other => <Link key={other} to={`/cards/${user.id}/${other}`}>Start {other}</Link>)}
        </nav>
    );
}

function CardSheet({ userId, year, onDeleted }) {
    const { user: me, isAdmin } = useOutletContext();
    const { data: saved, error, refetch } = useCard(userId, year);
    const { data: user } = useUser(userId);
    const changePencil = useChangePencil(userId);
    const navigate = useNavigate();
    const location = useLocation();
    const [params, setParams] = useSearchParams();

    const isMine = userId === me.id;
    const isScratch = useIsScratch();
    const canEdit = isMine || isAdmin;
    const draft = useDraft(userId, year);
    // A blank card, if one can be started here
    const blank = useMemo(() => (
        { userId, year, items: Array(ITEM_COUNT).fill(''), randomized: false, markedCells: [], cellDetails: {} }
    ), [userId, year]);
    const isMissing = saved === null;
    const started = saved ?? (isMissing && canEdit && creatableYears().includes(year) ? blank : undefined);
    const card = started && draft.edited ? { ...started, items: draft.edited } : started;
    const canOpen = (done) => card.randomized && (canEdit || done);

    // The open square is in the address, so that Back closes it
    const openIndex = params.has('square') ? Number(params.get('square')) : null;
    const isOpen = Boolean(card) && openIndex !== null && openIndex in card.items
        && canOpen(card.markedCells.includes(openIndex));
    const openSquare = useCallback(
        (index) => navigate(`?square=${index}`, { state: { fromCard: true }, preventScrollReset: true }),
        [navigate]
    );
    const closeSquare = () => (location.state?.fromCard ? navigate(-1) : setParams({}, { replace: true, preventScrollReset: true }));

    const color = card?.color ?? user?.color ?? (isMine ? me.color : undefined);
    const name = card?.userName ?? user?.name ?? (isMine ? me.name : null);

    if (isMissing && !card) {
        return (
            <Message color={color} title={`No ${year} card`}>
                <p>{isMine ? 'You don’t' : `${name ?? 'This player'} doesn’t`} have a card for this year.</p>
                <OtherYears user={user} year={year} canEdit={canEdit} />
            </Message>
        );
    }
    if (error && !card) {
        return (
            <Message color={color} title="Can’t load this card">
                <p>Check your connection, then try again.</p>
                <Button onClick={() => refetch()}>Try again</Button>
            </Message>
        );
    }

    const seed = `${userId}-${year}`;
    // Picking up another pencil writes the name again
    const tool = isScratch ? 'toothpick' : color;
    const isMade = !card || card.randomized;
    const count = isMade ? card?.markedCells.length ?? 0 : card.items.filter(item => item.trim()).length;
    const title = name ? `${name}’s ${year}` : String(year);
    return (
        <Desk color={color} flightId={`${userId}/${year}`}>
            <title>{title}</title>
            <header className={styles.header}>
                <h1 style={{ '--letters': titleWidth(title) }}>
                    {name && <><Lettering seed={seed} ink={INK.name} tool={tool}>{`${name}’s`}</Lettering> </>}
                    <span className={inkClass('year')}>{year}</span>
                </h1>
                {/* A new one once the card is there, so that loading isn't drawn as progress */}
                <Tally key={card ? 'card' : 'loading'} seed={seed} count={count} {...(!isMade && { what: 'written', delay: 0 })} />
                <OtherYears user={user} year={year} canEdit={canEdit} />
            </header>
            {!isMade && !canEdit && <p className={styles.waiting}>{name} is still making this card.</p>}
            <Maker
                seed={seed}
                card={card}
                draft={draft}
                canMake={canEdit}
                canOpen={canOpen}
                onOpen={openSquare}
            />
            <div className={styles.below}>
                <div className={styles.tools}>
                    {card && (
                        <div>
                            <PrintCard card={{ ...card, color, userName: name }} />
                            {saved && canEdit && <StartOver card={card} name={name} save={draft.save} onDeleted={onDeleted} />}
                        </div>
                    )}
                    {isMine && <ThisDevice user={me} />}
                </div>
                {isMine && (
                    <PencilPicker value={color} onChange={next => changePencil.mutate({ color: next, before: color })} />
                )}
            </div>
            {isOpen && (
                <SquareSlip key={openIndex} card={card} index={openIndex} canEdit={canEdit} onClosed={closeSquare} />
            )}
        </Desk>
    );
}

export default function CardScreen() {
    const { userId, year } = useParams();
    const [deleted, setDeleted] = useState(0);
    // Another card is another sheet: its marks are already there, not drawn again
    return (
        <CardSheet
            key={`${userId}/${year}/${deleted}`}
            userId={userId}
            year={Number(year)}
            onDeleted={() => setDeleted(deleted + 1)}
        />
    );
}
