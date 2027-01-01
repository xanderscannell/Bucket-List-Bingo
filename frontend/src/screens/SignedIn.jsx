import { Outlet, ScrollRestoration } from 'react-router';
import { useSession } from '../data/queries.js';
import Button from '../ui/Button.jsx';
import Message from './Message.jsx';
import Tabs from './Tabs.jsx';

// The screens inside need a signed-in device. They get the session as outlet context.
export default function SignedIn() {
    const session = useSession();

    if (session.isPending) return null;
    if (session.isError) {
        return (
            <Message title="Can’t reach the server">
                <p>Check your connection, then try again.</p>
                <Button onClick={() => session.refetch()}>Try again</Button>
            </Message>
        );
    }
    if (!session.data.user) {
        return (
            <Message title="Bucket List Bingo">
                <p>Open your personal link to sign in. If you can’t find it, ask whoever runs your game for a new one.</p>
            </Message>
        );
    }
    return (
        <>
            <Tabs me={session.data.user} />
            <Outlet context={session.data} />
            <ScrollRestoration />
        </>
    );
}
