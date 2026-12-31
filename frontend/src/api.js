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

export const getUsers = () => request('/users');
export const getUser = (userId) => request(`/users/${userId}`);
export const createUser = (bingoData) => request('/users', 'POST', bingoData);
export const deleteUser = (userId) => request(`/users/${userId}`, 'DELETE');

export const getBingoData = (userId) => request(`/users/${userId}/data`);
export const updateBingoData = (userId, data) => request(`/users/${userId}/data`, 'PUT', data);

export const getProgress = (userId) => request(`/users/${userId}/progress`);
export const updateProgress = (userId, progress) => request(`/users/${userId}/progress`, 'PUT', progress);
export const resetProgress = (userId) => request(`/users/${userId}/reset-progress`, 'POST');
export const markRandomized = (userId) => request(`/users/${userId}/randomize`, 'POST');

export const getCellDetails = (userId, itemIndex) => request(`/users/${userId}/cell/${itemIndex}/details`);
export const updateCellDetails = (userId, itemIndex, details) =>
    request(`/users/${userId}/cell/${itemIndex}/details`, 'PUT', details);
export const deleteCellDetails = (userId, itemIndex) =>
    request(`/users/${userId}/cell/${itemIndex}/details`, 'DELETE');

export const getActivityFeed = () => request('/activity/feed');
