import { useRef, useState } from 'react';
import * as api from '../api.js';
import { useCheckPlayers } from '../data/queries.js';
import Slip from '../paper/Slip.jsx';
import Button from '../ui/Button.jsx';
import LinkToSend from '../ui/LinkToSend.jsx';
import styles from './PlayerSlip.module.css';

// What an admin can do for a player: make their link, or delete them.
// `firstPath` is the link of someone who was just invited.
export default function PlayerSlip({ user, firstPath = null, origin, onClosed }) {
    const slip = useRef(null);
    const checkPlayers = useCheckPlayers();
    const [path, setPath] = useState(firstPath);
    const [asking, setAsking] = useState(null); // 'link', 'delete' or null
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState(null);

    async function putDown() {
        await slip.current?.close();
        onClosed();
    }

    async function attempt(action) {
        setBusy(true);
        setProblem(null);
        try {
            await action();
        } catch (error) {
            console.error('Error changing player:', error);
            setProblem('That didn’t work. Check your connection, then try again.');
        }
        setBusy(false);
    }

    const makeLink = () => attempt(async () => {
        setPath((await api.replaceLink(user.id)).path);
        setAsking(null);
    });

    const remove = () => attempt(async () => {
        await api.deleteUser(user.id);
        await putDown();
        await checkPlayers();
    });

    function renderContent() {
        if (path) {
            return (
                <>
                    <LinkToSend path={path}>
                        Send this link to {user.name}, and only to them. Whoever opens it is signed in as {user.name}.
                    </LinkToSend>
                    <div className={styles.buttons}><Button kind="quiet" onClick={putDown}>Done</Button></div>
                </>
            );
        }
        if (asking === 'link') {
            return (
                <div className={styles.buttons} role="alert">
                    <p>{user.name}’s old link will stop working, and their devices will be signed out.</p>
                    <Button disabled={busy} onClick={makeLink}>Make a new link</Button>
                    <Button kind="quiet" onClick={() => setAsking(null)}>Keep the old one</Button>
                </div>
            );
        }
        if (asking === 'delete') {
            return (
                <div className={styles.buttons} role="alert">
                    <p>This deletes {user.name}’s cards from every year, with their stories and photos, for good.</p>
                    <Button onClick={() => setAsking(null)}>Keep {user.name}</Button>
                    <Button kind="quiet" disabled={busy} onClick={remove}>Delete {user.name}</Button>
                </div>
            );
        }
        return (
            <>
                <p>{user.joined ? 'Lost their link? Make them a new one.' : 'They haven’t signed in yet. They need a link for that.'}</p>
                <div className={styles.buttons}>
                    <Button kind="hand" disabled={busy} onClick={user.joined ? () => setAsking('link') : makeLink}>
                        {user.joined ? 'New link' : 'Get their link'}
                    </Button>
                    <Button kind="quiet" onClick={() => setAsking('delete')}>Delete player</Button>
                    <Button kind="quiet" onClick={putDown}>Not now</Button>
                </div>
            </>
        );
    }

    return (
        <Slip ref={slip} label={user.name} origin={origin} onAskClose={putDown}>
            <div className={styles.layout}>
                <h2 tabIndex={-1} data-focus>{user.name}</h2>
                {renderContent()}
                {problem && <p role="alert">{problem}</p>}
            </div>
        </Slip>
    );
}
