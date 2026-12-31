import { useCallback } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router';
import { ITEM_COUNT } from '../bingo.js';
import { useCard, useChangePencil, useShuffle, useUser } from '../data/queries.js';
import Desk from '../paper/Desk.jsx';
import Button from '../ui/Button.jsx';
import Card from './Card.jsx';
import styles from './CardScreen.module.css';
import Message from './Message.jsx';
import PencilPicker from './PencilPicker.jsx';
import SquareSlip from './SquareSlip.jsx';
import Tally from './Tally.jsx';

// What to do before the card is in play
function Before({ card, canEdit }) {
    const shuffle = useShuffle(card.userId, card.year);
    if (card.draft) {
        const missing = card.items.filter(item => !item).length;
        return <p>{missing} of {ITEM_COUNT} squares still to write.</p>;
    }
    if (!canEdit) return <p>Not shuffled yet.</p>;
    return (
        <div className={styles.before}>
            <p>Shuffle to start. You only get one go, so check your squares first.</p>
            <Button kind="pencil" disabled={shuffle.isPending} onClick={() => shuffle.mutate()}>Shuffle</Button>
            {shuffle.isError && <p role="alert">That didn’t work. Check your connection, then try again.</p>}
        </div>
    );
}

// How many letters wide the title counts as. Its longest word has to fit on a line.
function titleWidth(title) {
    const longestWord = Math.max(...title.split(' ').map(word => word.length));
    return Math.max(10, Math.min(title.length, 15), longestWord);
}

function OtherYears({ user, year }) {
    const others = user?.years.filter(other => other !== year) ?? [];
    if (others.length === 0) return null;
    return (
        <nav className={styles.years} aria-label="Other years">
            {others.map(other => <Link key={other} to={`/cards/${user.id}/${other}`}>{other}</Link>)}
        </nav>
    );
}

function CardSheet({ userId, year }) {
    const { user: me, isAdmin } = useOutletContext();
    const { data: card, error, refetch } = useCard(userId, year);
    const { data: user } = useUser(userId);
    const changePencil = useChangePencil(userId);
    const navigate = useNavigate();
    const location = useLocation();
    const [params, setParams] = useSearchParams();

    const isMine = userId === me.id;
    const canEdit = isMine || isAdmin;
    const canOpen = (done) => card.randomized && (canEdit || done);

    // The open square is in the address, so that Back closes it
    const openIndex = params.has('square') ? Number(params.get('square')) : null;
    const isOpen = Boolean(card) && openIndex !== null && openIndex in card.items
        && canOpen(card.markedCells.includes(openIndex));
    const openSquare = useCallback(
        (index) => navigate(`?square=${index}`, { state: { fromCard: true } }),
        [navigate]
    );
    const closeSquare = () => (location.state?.fromCard ? navigate(-1) : setParams({}, { replace: true }));

    const color = card?.color ?? user?.color ?? (isMine ? me.color : undefined);
    const name = card?.userName ?? user?.name ?? (isMine ? me.name : null);

    if (error && !card) {
        if (error.status === 404) {
            return (
                <Message color={color} title={`No ${year} card`}>
                    <p>{isMine ? 'You haven’t' : `${name ?? 'This player'} hasn’t`} made one yet.</p>
                    <OtherYears user={user} year={year} />
                </Message>
            );
        }
        return (
            <Message color={color} title="Can’t load this card">
                <p>Check your connection, then try again.</p>
                <Button onClick={() => refetch()}>Try again</Button>
            </Message>
        );
    }

    const seed = `${userId}-${year}`;
    const title = name ? `${name}’s ${year}` : String(year);
    return (
        <Desk color={color}>
            <title>{title}</title>
            <header className={styles.header}>
                <h1 style={{ '--letters': titleWidth(title) }}>{title}</h1>
                <Tally seed={seed} count={card?.markedCells.length ?? 0} />
                <OtherYears user={user} year={year} />
            </header>
            {card && !card.randomized && <Before card={card} canEdit={canEdit} />}
            <Card seed={seed} card={card} canOpen={canOpen} onOpen={openSquare} />
            {isMine && (
                <PencilPicker value={color} onChange={next => changePencil.mutate({ color: next, before: color })} />
            )}
            {isOpen && (
                <SquareSlip key={openIndex} card={card} index={openIndex} canEdit={canEdit} onClosed={closeSquare} />
            )}
        </Desk>
    );
}

export default function CardScreen() {
    const { userId, year } = useParams();
    // Another card is another sheet: its marks are already there, not drawn again
    return <CardSheet key={`${userId}/${year}`} userId={userId} year={Number(year)} />;
}
