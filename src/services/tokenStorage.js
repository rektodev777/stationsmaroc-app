import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'userToken';

let cachedToken;
let pendingRead = null;
let tokenGeneration = 0;
let storageQueue = Promise.resolve();
const readStoredToken = () => Platform.OS === 'web'
    ? AsyncStorage.getItem(TOKEN_KEY)
    : SecureStore.getItemAsync(TOKEN_KEY);
const writeStoredToken = token => Platform.OS === 'web'
    ? AsyncStorage.setItem(TOKEN_KEY, token)
    : SecureStore.setItemAsync(TOKEN_KEY, token);
const deleteStoredToken = () => Platform.OS === 'web'
    ? AsyncStorage.removeItem(TOKEN_KEY)
    : SecureStore.deleteItemAsync(TOKEN_KEY);

const enqueueStorageOperation = operation => {
    const next = storageQueue.then(operation, operation);
    storageQueue = next.catch(() => undefined);
    return next;
};

export const getAuthToken = async () => {
    if (cachedToken !== undefined) return cachedToken;
    if (pendingRead) return pendingRead;

    const generation = tokenGeneration;
    const read = (async () => {
        let token = await readStoredToken();

        if (!token && Platform.OS !== 'web') {
            const legacyToken = await AsyncStorage.getItem(TOKEN_KEY);
            if (legacyToken) {
                token = legacyToken;
                await enqueueStorageOperation(async () => {
                    if (generation !== tokenGeneration) return;
                    await writeStoredToken(legacyToken);
                    await AsyncStorage.removeItem(TOKEN_KEY);
                });
            }
        }

        if (generation === tokenGeneration) {
            cachedToken = token || null;
        }
        return generation === tokenGeneration ? cachedToken : (cachedToken ?? null);
    })();

    pendingRead = read;
    try {
        return await read;
    } finally {
        if (pendingRead === read) pendingRead = null;
    }
};

export const setAuthToken = async token => {
    const generation = ++tokenGeneration;
    cachedToken = token || null;
    pendingRead = null;

    await enqueueStorageOperation(async () => {
        if (generation !== tokenGeneration) return;
        if (token) {
            await writeStoredToken(token);
        } else {
            await deleteStoredToken();
        }
        if (Platform.OS !== 'web') await AsyncStorage.removeItem(TOKEN_KEY);
    });
};

export const clearAuthToken = async () => {
    const generation = ++tokenGeneration;
    cachedToken = null;
    pendingRead = null;
    await enqueueStorageOperation(async () => {
        if (generation !== tokenGeneration) return;
        await deleteStoredToken();
        if (Platform.OS !== 'web') await AsyncStorage.removeItem(TOKEN_KEY);
    });
};
