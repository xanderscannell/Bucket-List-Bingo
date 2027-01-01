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
const usersKey = ['users'];
const cardsKey = (year) => ['cards', Number(year)];
const cardKey = (userId, year) => ['card', userId, Number(year)];

export const useSession = () => useQuery({ queryKey: sessionKey, queryFn: api.getSession, staleTime: Infinity });

// Something already loaded with the whole list, to show at once. It is still checked.
function useFromList(listKey, find) {
    const client = useQueryClient();
    return {
        initialData: () => client.getQueryData(listKey)?.find(find),
        initialDataUpdatedAt: () => client.getQueryState(listKey)?.dataUpdatedAt
    };
}

const usersQuery = { queryKey: usersKey, queryFn: api.getUsers };
const cardsQuery = (year) => ({ queryKey: cardsKey(year), queryFn: () => api.getCards(year) });

export const useUsers = () => useQuery(usersQuery);

export const useUser = (userId) => useQuery({
    queryKey: ['user', userId],
    queryFn: () => api.getUser(userId),
    ...useFromList(usersKey, user => user.id === userId)
});

// Everyone's cards for a year
export const useCards = (year) => useQuery({
    ...cardsQuery(year),
    enabled: Boolean(year),
    refetchInterval: CHECK_AGAIN
});

// Loads what Everyone shows, unless it is there. Returns the users.
export async function loadEveryone(client, year) {
    const [users] = await Promise.all([client.ensureQueryData(usersQuery), client.ensureQueryData(cardsQuery(year))]);
    return users;
}

// For after inviting or deleting someone
export function useCheckPlayers() {
    const client = useQueryClient();
    return () => Promise.all([usersKey, ['cards']].map(queryKey => client.invalidateQueries({ queryKey })));
}

async function getCardOrNull(userId, year) {
    try {
        return await api.getCard(userId, year);
    } catch (error) {
        if (error.status === 404) return null;
        throw error;
    }
}

// The card, or null if this player has none for the year
export const useCard = (userId, year) => useQuery({
    queryKey: cardKey(userId, year),
    queryFn: () => getCardOrNull(userId, year),
    ...useFromList(cardsKey(year), card => card.userId === userId),
    refetchInterval: CHECK_AGAIN
});

// Puts a card the server returned on screen. Returns whether it is a new one.
export function useShowCard() {
    const client = useQueryClient();
    return async (card) => {
        const queryKey = cardKey(card.userId, card.year);
        // A check that started before the change would bring the old card back
        await client.cancelQueries({ queryKey });
        await client.cancelQueries({ queryKey: cardsKey(card.year) });
        const isNew = !client.getQueryData(queryKey);
        client.setQueryData(queryKey, card);
        client.setQueryData(cardsKey(card.year), cards => (
            cards && [...cards.filter(other => other.userId !== card.userId), card]
        ));
        return isNew;
    };
}

// For after deleting a card
export function useRemoveCard() {
    const client = useQueryClient();
    return async ({ userId, year }) => {
        const queryKey = cardKey(userId, year);
        await client.cancelQueries({ queryKey });
        await client.cancelQueries({ queryKey: cardsKey(year) });
        const without = (user) => (
            user?.id === userId ? { ...user, years: user.years.filter(other => other !== year) } : user
        );
        client.setQueryData(cardsKey(year), cards => cards?.filter(card => card.userId !== userId));
        client.setQueryData(usersKey, users => users?.map(without));
        client.setQueryData(['user', userId], without);
        client.setQueryData(sessionKey, session => session && { ...session, user: without(session.user) });
        client.setQueryData(queryKey, null);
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

// Changes your pencil at once, and puts the old one back if saving fails
export function useChangePencil(userId) {
    const client = useQueryClient();
    const show = (color) => {
        client.setQueriesData({ queryKey: ['card', userId] }, card => card && { ...card, color });
        client.setQueriesData({ queryKey: ['cards'] }, cards => (
            cards?.map(card => (card.userId === userId ? { ...card, color } : card))
        ));
        client.setQueryData(usersKey, users => users?.map(user => (user.id === userId ? { ...user, color } : user)));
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
