async function request(endpoint, method = 'GET', body, options) {
    const response = await fetch(`/api${endpoint}`, {
        ...options,
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    if (!response.ok) {
        // This device was signed out. The page that loads says so.
        if (response.status === 401) location.reload();
        const error = new Error(`API Error: ${response.status} ${response.statusText}`);
        error.status = response.status;
        throw error;
    }

    return response.status === 204 ? null : response.json();
}

const cardPath = (userId, year) => `/users/${userId}/cards/${year}`;

export const getSession = () => request('/session');
export const previewLink = (token) => request('/session/preview', 'POST', { token });
export const signIn = (token) => request('/session', 'POST', { token });
export const signOut = () => request('/session', 'DELETE');

// Replaces a user's personal link and signs out their devices. For admins.
export const replaceLink = (userId) => request(`/users/${userId}/link`, 'POST');
// A link that works for an hour, to sign in on one more device
export const createDeviceLink = (userId) => request(`/users/${userId}/device-link`, 'POST');

export const getUsers = () => request('/users');
export const getUser = (userId) => request(`/users/${userId}`);
export const createUser = (userName) => request('/users', 'POST', { userName });
export const changeColor = (userId, color) => request(`/users/${userId}`, 'PATCH', { color });
export const deleteUser = (userId) => request(`/users/${userId}`, 'DELETE');

export const getCards = (year) => request(`/cards?year=${year}`);
export const getCard = (userId, year) => request(cardPath(userId, year));
// keepalive lets it finish when the page is closed
export const saveCard = (userId, year, items) =>
    request(cardPath(userId, year), 'PUT', { items }, { keepalive: true });
export const deleteCard = (userId, year) => request(cardPath(userId, year), 'DELETE');

// options: items is the shuffled order, if already chosen; again allows a second shuffle
export const shuffleCard = (userId, year, options) => request(`${cardPath(userId, year)}/shuffle`, 'POST', options);
export const resetProgress = (userId, year) => request(`${cardPath(userId, year)}/reset`, 'POST');

export const saveSquare = (userId, year, itemIndex, details) =>
    request(`${cardPath(userId, year)}/squares/${itemIndex}`, 'PUT', details);
export const unmarkSquare = (userId, year, itemIndex) =>
    request(`${cardPath(userId, year)}/squares/${itemIndex}`, 'DELETE');

export const getActivityFeed = () => request('/activity/feed');
