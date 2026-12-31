import { useEffect, useState } from 'react';
import * as api from '../api.js';
import EmptyState from '../components/EmptyState.jsx';
import { UsersSkeleton } from '../components/Skeletons.jsx';

export default function UsersView({ currentUserId, onSelect, onDelete, onCreate }) {
    const [users, setUsers] = useState(null);

    useEffect(() => {
        api.getUsers().then(setUsers, error => {
            console.error('Error fetching users:', error);
            setUsers([]);
        });
    }, []);

    async function handleDelete(event, user) {
        event.stopPropagation();
        if (!confirm(`Are you sure you want to delete ${user.name} and all their bingo cards? This cannot be undone.`)) return;
        const remaining = await onDelete(user.id);
        if (remaining) setUsers(remaining);
    }

    function renderUsers() {
        if (!users) return <UsersSkeleton />;
        if (users.length === 0) {
            return (
                <EmptyState
                    icon="👋"
                    title="No one here yet!"
                    description="Create your first bingo card to get started."
                >
                    <button className="btn btn-primary" onClick={onCreate}>Create First Card</button>
                </EmptyState>
            );
        }
        return users.map(user => {
            const isActive = user.id === currentUserId;
            return (
                <div
                    key={user.id}
                    className={`user-card ${isActive ? 'active' : ''}`}
                    onClick={() => onSelect(user)}
                >
                    <div className="user-info">
                        <h3>{user.name}{isActive && ' (Current)'}</h3>
                        <p>Created: {new Date(user.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="user-actions">
                        <button
                            className="btn btn-danger btn-sm delete-user-btn"
                            onClick={event => handleDelete(event, user)}
                        >
                            Delete
                        </button>
                    </div>
                </div>
            );
        });
    }

    return (
        <div className="view active">
            <div className="container">
                <h1>Switch User</h1>
                <div className="subtitle">Select a user or create a new one</div>

                <div style={{ marginBottom: 20 }}>{renderUsers()}</div>

                <div style={{ textAlign: 'center', marginTop: 30 }}>
                    <button className="btn btn-primary btn-lg btn-block" onClick={onCreate}>Create New User</button>
                </div>
            </div>
        </div>
    );
}
