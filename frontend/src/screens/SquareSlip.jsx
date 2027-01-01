import { useRef, useState } from 'react';
import * as api from '../api.js';
import { useShowCard } from '../data/queries.js';
import Prints from '../paper/Prints.jsx';
import Slip from '../paper/Slip.jsx';
import { inkClass } from '../inks.js';
import { pencilStyle } from '../pencils.js';
import Button from '../ui/Button.jsx';
import { useWords } from '../theme.js';
import { compressImage, longDate, today } from '../utils.js';
import styles from './SquareSlip.module.css';

const MAX_PHOTOS = 20;

function count(number, thing) {
    return `${number} ${thing}${number === 1 ? '' : 's'}`;
}

// What rubbing this square out would lose, in words, or null
function losses(details) {
    const lost = [details.notes && 'the story', details.photos.length && count(details.photos.length, 'photo')];
    return lost.filter(Boolean).join(' and ') || null;
}

function Story({ details }) {
    if (!details.date && !details.notes && !details.photos.length) return <p>Done, with no story written down.</p>;
    return (
        <>
            {details.date && <p>{longDate(details.date)}</p>}
            <Prints photos={details.photos} />
            {details.notes && <p className={styles.story}>{details.notes}</p>}
        </>
    );
}

// One square, picked up off the card: its story, and the way to color it in.
// onClosed is called once the slip is back down. Away from the card, `who` says
// whose it is, and `origin` returns what it was picked up from.
export default function SquareSlip({ card, index, who, canEdit, origin, onClosed }) {
    const slip = useRef(null);
    const showCard = useShowCard();
    const words = useWords();
    const done = card.markedCells.includes(index);
    // What was here when the slip was picked up. The card may be checked again meanwhile.
    const [saved] = useState(() => ({
        date: done ? '' : today(), notes: '', photos: [],
        ...Object.fromEntries(Object.entries(card.cellDetails[index] ?? {}).filter(([, value]) => value))
    }));
    const [date, setDate] = useState(saved.date);
    const [notes, setNotes] = useState(saved.notes);
    const [photos, setPhotos] = useState(saved.photos);
    const [busy, setBusy] = useState(null); // 'photos', 'saving' or null
    const [asking, setAsking] = useState(null); // 'discard', 'erase' or null
    const [problem, setProblem] = useState(null);

    const changed = date !== saved.date || notes !== saved.notes || photos !== saved.photos;

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    function askClose() {
        if (busy === 'saving') return;
        if (canEdit && changed) setAsking('discard');
        else putDown();
    }

    // Sends the change, puts the slip down, and only then shows the card
    // changing, so that the pencil can be seen at work.
    async function send(request) {
        setBusy('saving');
        setProblem(null);
        try {
            const next = await request;
            await putDown();
            await showCard(next);
        } catch (error) {
            console.error('Error saving square:', error);
            setProblem('That didn’t save. Check your connection, then try again.');
            setBusy(null);
        }
    }

    const save = () => send(api.saveSquare(card.userId, card.year, index, { date: date || null, notes, photos }));
    const erase = () => send(api.unmarkSquare(card.userId, card.year, index));

    async function addPhotos(event) {
        const files = [...event.target.files];
        // So that the same file can be chosen again
        event.target.value = '';
        setBusy('photos');
        setProblem(null);
        const unread = [];
        const added = [];
        for (const file of files.slice(0, MAX_PHOTOS - photos.length)) {
            try {
                added.push(await compressImage(file));
            } catch (error) {
                console.error('Error reading photo:', error);
                unread.push(file.name);
            }
        }
        setPhotos(current => [...new Set([...current, ...added])]);
        if (unread.length) setProblem(`Couldn’t read ${unread.join(', ')}. Try another photo.`);
        else if (files.length > MAX_PHOTOS - photos.length) setProblem(`A square holds ${MAX_PHOTOS} photos.`);
        setBusy(null);
    }

    function renderActions() {
        if (asking === 'discard') {
            return (
                <div className={styles.ask} role="alert">
                    <p>You haven’t saved this yet.</p>
                    <Button onClick={() => setAsking(null)}>Keep writing</Button>
                    <Button kind="quiet" onClick={putDown}>Throw it away</Button>
                </div>
            );
        }
        if (asking === 'erase') {
            return (
                <div className={styles.ask} role="alert">
                    <p>This also deletes {losses(saved)}, for good.</p>
                    <Button onClick={() => setAsking(null)}>Keep it</Button>
                    <Button kind="quiet" disabled={Boolean(busy)} onClick={erase}>{words.unmark}</Button>
                </div>
            );
        }
        return (
            <div className={styles.actions}>
                {(!done || changed) && (
                    <Button kind="hand" disabled={Boolean(busy)} onClick={save}>
                        {busy === 'saving' ? 'Saving…' : done ? 'Save the story' : words.mark}
                    </Button>
                )}
                {done && (
                    <Button
                        kind="quiet"
                        disabled={Boolean(busy)}
                        onClick={() => (losses(saved) ? setAsking('erase') : erase())}
                    >
                        {words.unmark}
                    </Button>
                )}
                <Button kind="quiet" disabled={busy === 'saving'} onClick={askClose}>
                    {done && !changed ? 'Close' : 'Not now'}
                </Button>
            </div>
        );
    }

    return (
        <Slip
            ref={slip}
            label={card.items[index]}
            origin={origin ?? (() => document.querySelector(`[data-square="${index}"]`))}
            onAskClose={askClose}
        >
            <div className={styles.layout}>
                <div>
                    <h2 className={styles.item} tabIndex={-1} data-focus>{card.items[index]}</h2>
                    {who && <p className={styles.who} style={pencilStyle(card.color)}><b className={inkClass('name')}>{who}</b></p>}
                </div>
                {canEdit ? (
                    <>
                        <label className={styles.field}>
                            When
                            <input type="date" value={date} onChange={event => setDate(event.target.value)} />
                        </label>
                        <label className={styles.field}>
                            What happened?
                            <textarea
                                className={styles.lines}
                                rows={3}
                                maxLength={5000}
                                value={notes}
                                onChange={event => setNotes(event.target.value)}
                            />
                        </label>
                        <Prints photos={photos} onRemove={photo => setPhotos(photos.filter(other => other !== photo))} />
                        {photos.length < MAX_PHOTOS && (
                            <label className={styles.add}>
                                {busy === 'photos' ? 'Adding…' : photos.length ? 'Add more photos' : 'Add photos'}
                                <input
                                    className="visually-hidden"
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    disabled={Boolean(busy)}
                                    onChange={addPhotos}
                                />
                            </label>
                        )}
                        {problem && <p role="alert">{problem}</p>}
                        {renderActions()}
                    </>
                ) : (
                    <>
                        <Story details={saved} />
                        <div className={styles.actions}><Button onClick={putDown}>Close</Button></div>
                    </>
                )}
            </div>
        </Slip>
    );
}
