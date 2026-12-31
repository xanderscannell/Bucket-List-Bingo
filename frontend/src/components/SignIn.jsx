import { useEffect, useState } from 'react';
import * as api from '../api.js';

function Page({ title, children }) {
    return (
        <div className="main-content">
            <div className="view active">
                <div className="container" style={{ maxWidth: 600, textAlign: 'center' }}>
                    <h1>{title}</h1>
                    {children}
                </div>
            </div>
        </div>
    );
}

// Shows its children, given the session, once this device is signed in.
// Opening a personal link (/join#token) signs it in.
export default function SignIn({ children }) {
    const [session, setSession] = useState(null);
    const [invitedName, setInvitedName] = useState(null);
    const [error, setError] = useState(null);
    const token = location.pathname === '/join' ? location.hash.slice(1) : '';

    useEffect(() => {
        // Pasting another link into this tab only changes the hash
        const reload = () => location.reload();
        window.addEventListener('hashchange', reload);

        if (token) {
            api.previewLink(token).then(({ name }) => setInvitedName(name), showError);
        } else {
            api.getSession().then(setSession, showError);
        }
        return () => window.removeEventListener('hashchange', reload);
    }, []);

    function showError(problem) {
        console.error('Error signing in:', problem);
        setError(problem.status === 404
            ? 'This link does not work any more. Ask for a new one.'
            : 'Could not reach the server. Try refreshing.');
    }

    async function join() {
        try {
            const joined = await api.signIn(token);
            history.replaceState(null, '', '/');
            setInvitedName(null);
            setSession(joined);
        } catch (problem) {
            showError(problem);
        }
    }

    if (error) return <Page title="Oops!"><p>{error}</p></Page>;
    if (invitedName) {
        return (
            <Page title={`Hi ${invitedName}!`}>
                <p>This keeps you signed in on this device.</p>
                <button className="btn btn-primary btn-lg btn-block" onClick={join}>Continue as {invitedName}</button>
            </Page>
        );
    }
    if (!session) return null;
    if (!session.user) {
        return (
            <Page title="Bucket List Bingo!">
                <p>Open your personal link to sign in. If you can't find it, ask for a new one.</p>
            </Page>
        );
    }
    return children(session);
}
