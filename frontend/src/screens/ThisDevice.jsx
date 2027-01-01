import { useRef, useState } from 'react';
import * as api from '../api.js';
import Slip from '../paper/Slip.jsx';
import Button from '../ui/Button.jsx';
import LinkToSend from '../ui/LinkToSend.jsx';
import styles from './ThisDevice.module.css';

function DeviceSlip({ user, kind, origin, onClosed }) {
    const slip = useRef(null);
    const [path, setPath] = useState(null);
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
            console.error('Error changing devices:', error);
            setProblem('That didn’t work. Check your connection, then try again.');
        }
        setBusy(false);
    }

    const makeLink = () => attempt(async () => setPath((await api.createDeviceLink(user.id)).path));
    const signOut = () => attempt(async () => {
        await api.signOut();
        location.assign('/');
    });

    const title = kind === 'add' ? 'Add a device' : 'Sign out';
    return (
        <Slip ref={slip} label={title} origin={origin} onAskClose={putDown}>
            <div className={styles.layout}>
                <h2 tabIndex={-1} data-focus>{title}</h2>
                {path ? (
                    <LinkToSend path={path}>Open this on your other device within an hour.</LinkToSend>
                ) : (
                    <p>
                        {kind === 'add'
                            ? 'Get a link that signs in your phone, tablet or computer. It works for an hour.'
                            : 'You’ll need your personal link to sign in here again.'}
                    </p>
                )}
                {problem && <p role="alert">{problem}</p>}
                <div className={styles.buttons}>
                    {kind === 'add' && !path && <Button kind="hand" disabled={busy} onClick={makeLink}>Get a link</Button>}
                    {kind === 'leave' && <Button disabled={busy} onClick={signOut}>Sign out</Button>}
                    <Button kind="quiet" onClick={putDown}>{path ? 'Done' : 'Not now'}</Button>
                </div>
            </div>
        </Slip>
    );
}

// Signing in elsewhere, and signing out here
export default function ThisDevice({ user }) {
    const [open, setOpen] = useState(null); // 'add', 'leave' or null
    const bar = useRef(null);
    return (
        <div ref={bar} className={styles.bar}>
            <Button kind="quiet" onClick={() => setOpen('add')}>Add a device</Button>
            <Button kind="quiet" onClick={() => setOpen('leave')}>Sign out</Button>
            {open && <DeviceSlip user={user} kind={open} origin={() => bar.current} onClosed={() => setOpen(null)} />}
        </div>
    );
}
