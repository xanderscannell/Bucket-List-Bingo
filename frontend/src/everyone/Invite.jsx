import { useRef, useState } from 'react';
import * as api from '../api.js';
import { useCheckPlayers } from '../data/queries.js';
import Button from '../ui/Button.jsx';
import PlayerSlip from './PlayerSlip.jsx';
import styles from './Invite.module.css';

// The next line of the race is blank: an admin writes a name on it to invite someone
export default function Invite() {
    const form = useRef(null);
    const checkPlayers = useCheckPlayers();
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState(null);
    const [invited, setInvited] = useState(null); // { user, path }

    async function invite(event) {
        event.preventDefault();
        if (!name.trim() || busy) return;
        setBusy(true);
        setProblem(null);
        try {
            const { user } = await api.createUser(name.trim());
            setName('');
            // Without a link they are still invited. The slip can make one.
            const path = await api.replaceLink(user.id).then(link => link.path, () => null);
            setInvited({ user, path });
            checkPlayers();
        } catch (error) {
            console.error('Error inviting player:', error);
            setProblem(`Couldn’t add ${name.trim()}. Check your connection, then try again.`);
        }
        setBusy(false);
    }

    return (
        <form ref={form} className={styles.invite} onSubmit={invite}>
            <label>
                Who else is playing?
                <input value={name} maxLength={100} autoComplete="off" onChange={event => setName(event.target.value)} />
            </label>
            <Button type="submit" disabled={!name.trim() || busy}>{busy ? 'Inviting…' : 'Invite'}</Button>
            {problem && <p role="alert">{problem}</p>}
            {invited && (
                <PlayerSlip user={invited.user} firstPath={invited.path} origin={() => form.current} onClosed={() => setInvited(null)} />
            )}
        </form>
    );
}
