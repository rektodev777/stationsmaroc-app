import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

// Le jeton est stocké dans le Keychain (iOS) / Keystore (Android), jamais en clair.
const TOKEN_KEY = 'userToken';
const SECURE_OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

let cachedToken;
let pendingRead = null;

const readToken = async () => {
    let token = await SecureStore.getItemAsync(TOKEN_KEY, SECURE_OPTIONS);
    if (token) return token;

    // Migration des anciennes versions qui stockaient le jeton dans AsyncStorage.
    const legacy = await AsyncStorage.getItem(TOKEN_KEY);
    if (legacy) {
        await SecureStore.setItemAsync(TOKEN_KEY, legacy, SECURE_OPTIONS);
        await AsyncStorage.removeItem(TOKEN_KEY);
        token = legacy;
    }
    return token || null;
};

export const getAuthToken = async () => {
    if (cachedToken !== undefined) return cachedToken;

    if (!pendingRead) {
        pendingRead = readToken()
            .catch(() => null)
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

export const saveAuthToken = async token => {
    await SecureStore.setItemAsync(TOKEN_KEY, token, SECURE_OPTIONS);
    cachedToken = token || null;
};

export const deleteAuthToken = async () => {
    cachedToken = null;
    pendingRead = null;
    await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY, SECURE_OPTIONS).catch(() => undefined),
        AsyncStorage.removeItem(TOKEN_KEY).catch(() => undefined),
    ]);
};

// Conservés pour compatibilité avec le code existant.
export const cacheAuthToken = token => {
    cachedToken = token || null;
};

export const clearAuthTokenCache = () => {
    cachedToken = null;
    pendingRead = null;
};
