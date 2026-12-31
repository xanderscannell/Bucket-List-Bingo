async function request(endpoint, method = 'GET', body) {
    const response = await fetch(`/api${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.status === 204 ? null : response.json();
}

const cardPath = (userId, year) => `/users/${userId}/cards/${year}`;

export const getUsers = () => request('/users');
export const getUser = (userId) => request(`/users/${userId}`);
export const createUser = (bingoData) => request('/users', 'POST', bingoData);
export const deleteUser = (userId) => request(`/users/${userId}`, 'DELETE');

export const getCard = (userId, year) => request(cardPath(userId, year));
export const saveCard = (userId, year, items) => request(cardPath(userId, year), 'PUT', { items });
export const deleteCard = (userId, year) => request(cardPath(userId, year), 'DELETE');

export const updateProgress = (userId, year, progress) => request(`${cardPath(userId, year)}/progress`, 'PUT', progress);
export const resetProgress = (userId, year) => request(`${cardPath(userId, year)}/reset`, 'POST');

export const updateSquareDetails = (userId, year, itemIndex, details) =>
    request(`${cardPath(userId, year)}/squares/${itemIndex}`, 'PUT', details);
export const deleteSquareDetails = (userId, year, itemIndex) =>
    request(`${cardPath(userId, year)}/squares/${itemIndex}`, 'DELETE');

export const getActivityFeed = () => request('/activity/feed');
