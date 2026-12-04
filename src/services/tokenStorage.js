import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'userToken';

let cachedToken;
let pendingRead = null;

export const getAuthToken = async () => {
    if (cachedToken !== undefined) return cachedToken;

    if (!pendingRead) {
        pendingRead = AsyncStorage.getItem(TOKEN_KEY)
            .then(token => {
                cachedToken = token;
                return token;
            })
            .finally(() => {
                pendingRead = null;
            });
    }

    return pendingRead;
};

export const cacheAuthToken = token => {
    cachedToken = token || null;
};

export const clearAuthTokenCache = () => {
    cachedToken = null;
    pendingRead = null;
};
