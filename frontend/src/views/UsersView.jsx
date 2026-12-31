import { useEffect, useState } from 'react';
import * as api from '../api.js';
import LinkBox from '../components/LinkBox.jsx';
import { UsersSkeleton } from '../components/Skeletons.jsx';

export default function UsersView({ me, isAdmin, currentUserId, onSelect, onDelete }) {
    const [users, setUsers] = useState(null);
    const [link, setLink] = useState(null);

    useEffect(() => {
        api.getUsers().then(setUsers, error => {
            console.error('Error fetching users:', error);
            setUsers([]);
        });
    }, []);

    async function handleDelete(user) {
        if (!confirm(`Are you sure you want to delete ${user.name} and all their bingo cards? This cannot be undone.`)) return;
        const remaining = await onDelete(user.id);
        if (remaining) setUsers(remaining);
    }

    async function showLink(createLink, description) {
        try {
            const { path } = await createLink();
            setLink({ path, description });
            setUsers(await api.getUsers());
        } catch (error) {
            console.error('Error creating link:', error);
            alert('Failed to make a link. Please try again.');
        }
    }

    function handleNewLink(user) {
        const warning = `Make a new link for ${user.name}? Their old link will stop working, and their devices will be signed out.`;
        if (user.joined && !confirm(warning)) return;
        showLink(() => api.replaceLink(user.id), `Send this to ${user.name}. It replaces any earlier link. Anyone who has it can sign in as them.`);
    }

    function handleInvite() {
        const name = prompt('Who do you want to invite?')?.trim();
        if (!name) return;
        showLink(async () => {
            const { user } = await api.createUser({ userName: name });
            return api.replaceLink(user.id);
        }, `Send this to ${name}. Anyone who has it can sign in as them.`);
    }

    async function handleSignOut() {
        if (!confirm('Sign out on this device? You need your personal link to sign in again.')) return;
        try {
            await api.signOut();
            location.reload();
        } catch (error) {
            console.error('Error signing out:', error);
            alert('Failed to sign out. Please try again.');
        }
    }

    function renderActions(user) {
        const isMe = user.id === me.id;
        const actions = [
            isMe && ['Add a device', () => showLink(
                () => api.createDeviceLink(me.id), 'Open this on your other device within an hour.')],
            isMe && ['Sign out', handleSignOut],
            isAdmin && !isMe && [user.joined ? 'New link' : 'Get link', () => handleNewLink(user)],
            isAdmin && !isMe && ['Delete', () => handleDelete(user), 'btn-danger delete-user-btn']
        ];
        return actions.filter(Boolean).map(([label, onClick, style = 'btn-secondary']) => (
            <button
                key={label}
                className={`btn btn-sm ${style}`}
                onClick={event => { event.stopPropagation(); onClick(); }}
            >
                {label}
            </button>
        ));
    }

    return (
        <div className="view active">
            <div className="container">
                <h1>Players</h1>
                <div className="subtitle">Select a player to see their cards</div>

                {link && <LinkBox key={link.path} {...link} />}

                <div style={{ marginBottom: 20 }}>
                    {!users ? <UsersSkeleton /> : users.map(user => (
                        <div
                            key={user.id}
                            className={`user-card ${user.id === currentUserId ? 'active' : ''}`}
                            onClick={() => onSelect(user)}
                        >
                            <div className="user-info">
                                <h3>{user.name}{user.id === me.id && ' (You)'}</h3>
                                <p>
                                    Cards: {user.years.join(', ') || 'none yet'}
                                    {!user.joined && <><br />Has not signed in yet</>}
                                </p>
                            </div>
                            <div className="user-actions">{renderActions(user)}</div>
                        </div>
                    ))}
                </div>

                {isAdmin && (
                    <div style={{ textAlign: 'center', marginTop: 30 }}>
                        <button className="btn btn-primary btn-lg btn-block" onClick={handleInvite}>Invite Someone</button>
                    </div>
                )}
            </div>
        </div>
    );
}
