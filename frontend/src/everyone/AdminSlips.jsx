import { useRef, useState } from 'react';
import * as api from '../api.js';
import { useCheckPlayers } from '../data/queries.js';
import Slip from '../paper/Slip.jsx';
import Button from '../ui/Button.jsx';
import LinkToSend from '../ui/LinkToSend.jsx';
import styles from './AdminSlips.module.css';

// Runs an action of an admin, and keeps track of how it goes
function useAttempt() {
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState(null);

    async function attempt(action) {
        setBusy(true);
        setProblem(null);
        try {
            await action();
        } catch (error) {
            console.error('Error changing players:', error);
            setProblem('That didn’t work. Check your connection, then try again.');
        }
        setBusy(false);
    }

    return { busy, problem, attempt };
}

function AdminSlip({ ref, title, origin, problem, onAskClose, children }) {
    return (
        <Slip ref={ref} label={title} origin={origin} onAskClose={onAskClose}>
            <div className={styles.layout}>
                <h2 tabIndex={-1} data-focus>{title}</h2>
                {children}
                {problem && <p role="alert">{problem}</p>}
            </div>
        </Slip>
    );
}

function PersonalLink({ name, path }) {
    return (
        <LinkToSend path={path}>
            Send this link to {name}, and only to them. Whoever opens it is signed in as {name}.
        </LinkToSend>
    );
}

// Makes a player's link
export function LinkSlip({ user, origin, onClosed }) {
    const slip = useRef(null);
    const { busy, problem, attempt } = useAttempt();
    const [path, setPath] = useState(null);

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    const makeLink = () => attempt(async () => setPath((await api.replaceLink(user.id)).path));

    return (
        <AdminSlip ref={slip} title={`A link for ${user.name}`} origin={origin} problem={problem} onAskClose={putDown}>
            {path ? <PersonalLink name={user.name} path={path} /> : (
                <p>
                    {user.joined
                        ? `${user.name}’s old link will stop working, and their devices will be signed out.`
                        : `${user.name} hasn’t signed in yet. This replaces any link you sent them before.`}
                </p>
            )}
            <div className={styles.buttons}>
                {!path && <Button kind="hand" disabled={busy} onClick={makeLink}>Make a new link</Button>}
                <Button kind="quiet" onClick={putDown}>{path ? 'Done' : 'Not now'}</Button>
            </div>
        </AdminSlip>
    );
}

// Deletes a player
export function DeleteSlip({ user, origin, onClosed }) {
    const slip = useRef(null);
    const checkPlayers = useCheckPlayers();
    const { busy, problem, attempt } = useAttempt();

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    const remove = () => attempt(async () => {
        await api.deleteUser(user.id);
        await putDown();
        await checkPlayers();
    });

    return (
        <AdminSlip ref={slip} title={`Delete ${user.name}?`} origin={origin} problem={problem} onAskClose={putDown}>
            <p>
                {user.years.length > 0
                    ? `This also deletes their cards (${user.years.join(', ')}) with all stories and photos, for good.`
                    : 'They don’t have any cards. This can’t be undone.'}
            </p>
            <div className={styles.buttons}>
                <Button onClick={putDown}>Keep {user.name}</Button>
                <Button kind="quiet" disabled={busy} onClick={remove}>Delete {user.name}</Button>
            </div>
        </AdminSlip>
    );
}

// Adds a player, and makes their first link
export function InviteSlip({ origin, onClosed }) {
    const slip = useRef(null);
    const checkPlayers = useCheckPlayers();
    const { busy, problem, attempt } = useAttempt();
    const [name, setName] = useState('');
    // Kept if only making the link fails, so that trying again doesn't add them twice
    const [user, setUser] = useState(null);
    const [path, setPath] = useState(null);

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    function invite(event) {
        event.preventDefault();
        if (!name.trim() || busy) return;
        attempt(async () => {
            let added = user;
            if (!added) {
                added = (await api.createUser(name.trim())).user;
                setUser(added);
                checkPlayers();
            }
            setPath((await api.replaceLink(added.id)).path);
        });
    }

    return (
        <AdminSlip ref={slip} title={path ? `${user.name} is in!` : 'Invite someone'} origin={origin} problem={problem} onAskClose={putDown}>
            {path ? (
                <>
                    <PersonalLink name={user.name} path={path} />
                    <div className={styles.buttons}><Button kind="quiet" onClick={putDown}>Done</Button></div>
                </>
            ) : (
                <form className={styles.layout} onSubmit={invite}>
                    <label>
                        What’s their name?
                        <input
                            className={styles.name}
                            value={name}
                            maxLength={100}
                            autoComplete="off"
                            readOnly={Boolean(user)}
                            onChange={event => setName(event.target.value)}
                        />
                    </label>
                    <div className={styles.buttons}>
                        <Button kind="hand" type="submit" disabled={!name.trim() || busy}>{busy ? 'Inviting…' : 'Invite'}</Button>
                        <Button kind="quiet" onClick={putDown}>Not now</Button>
                    </div>
                </form>
            )}
        </AdminSlip>
    );
}
