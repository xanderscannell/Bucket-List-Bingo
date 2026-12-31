import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';

// Other people color in squares too, so cards on screen are checked again now and then
const CHECK_AGAIN = 30_000;

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 10_000,
            // The server has answered; asking again won't change its mind
            retry: (failures, error) => !(error.status < 500) && failures < 2
        }
    }
});

const sessionKey = ['session'];
const cardKey = (userId, year) => ['card', userId, Number(year)];

export const useSession = () => useQuery({ queryKey: sessionKey, queryFn: api.getSession, staleTime: Infinity });

export const useUser = (userId) => useQuery({ queryKey: ['user', userId], queryFn: () => api.getUser(userId) });

export const useCard = (userId, year) => useQuery({
    queryKey: cardKey(userId, year),
    queryFn: () => api.getCard(userId, year),
    refetchInterval: CHECK_AGAIN
});

// Puts a card the server returned on screen
export function useShowCard() {
    const client = useQueryClient();
    return async (card) => {
        const queryKey = cardKey(card.userId, card.year);
        // A check that started before the change would bring the old card back
        await client.cancelQueries({ queryKey });
        client.setQueryData(queryKey, card);
    };
}

export function useSignIn() {
    const client = useQueryClient();
    return useMutation({
        mutationFn: api.signIn,
        onSuccess: (session) => {
            client.clear();
            client.setQueryData(sessionKey, session);
        }
    });
}

export function useShuffle(userId, year) {
    const showCard = useShowCard();
    return useMutation({ mutationFn: () => api.shuffleCard(userId, year, {}), onSuccess: showCard });
}

// Changes your pencil at once, and puts the old one back if saving fails
export function useChangePencil(userId) {
    const client = useQueryClient();
    const show = (color) => {
        client.setQueriesData({ queryKey: ['card', userId] }, card => card && { ...card, color });
        client.setQueryData(['user', userId], user => user && { ...user, color });
        client.setQueryData(sessionKey, session => (
            session?.user?.id === userId ? { ...session, user: { ...session.user, color } } : session
        ));
    };
    return useMutation({
        scope: { id: 'pencil' },
        mutationFn: ({ color }) => api.changeColor(userId, color),
        onMutate: ({ color }) => show(color),
        onError: (error, { before }) => show(before)
    });
}
