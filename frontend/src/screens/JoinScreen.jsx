import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import * as api from '../api.js';
import { useSignIn } from '../data/queries.js';
import Button from '../ui/Button.jsx';
import Message from './Message.jsx';

// Where a personal link (/join#token) opens
export default function JoinScreen() {
    const token = useLocation().hash.slice(1);
    const navigate = useNavigate();
    const signIn = useSignIn();
    const invited = useQuery({ queryKey: ['invited', token], queryFn: () => api.previewLink(token), staleTime: Infinity });

    const error = invited.error ?? signIn.error;
    if (error?.status === 404 || error?.status === 400) {
        return <Message title="This link doesn’t work"><p>It may have been replaced. Ask for a new one.</p></Message>;
    }
    if (error) {
        return (
            <Message title="Can’t reach the server">
                <p>Check your connection, then try again.</p>
                <Button onClick={() => { signIn.reset(); invited.refetch(); }}>Try again</Button>
            </Message>
        );
    }
    if (!invited.data) return null;

    const { name } = invited.data;
    return (
        <Message title={`Hi ${name}!`}>
            <p>This keeps you signed in on this device.</p>
            <Button
                disabled={signIn.isPending}
                onClick={() => signIn.mutate(token, { onSuccess: () => navigate('/', { replace: true }) })}
            >
                Continue as {name}
            </Button>
        </Message>
    );
}
