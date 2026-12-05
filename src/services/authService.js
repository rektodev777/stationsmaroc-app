import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ENDPOINT } from '../constants';
import { clearAuthToken, getAuthToken, setAuthToken } from './tokenStorage';

const AUTH_TIMEOUT = 15000;
const SESSION_DURATION = 30 * 60 * 1000; // 30 min en ms
const LOGIN_TIMESTAMP_KEY = 'loginTimestamp';
let authRequestVersion = 0;

const apiClient = axios.create({
  baseURL: API_ENDPOINT,
  timeout: AUTH_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// Intercepteur pour ajouter le token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const setupResponseInterceptors = (navigation) => {
  apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401) {
        await logoutUser();
        navigation.navigate('Login');
      }
      return Promise.reject(error);
    }
  );
};

export const loginUser = async (email, password) => {
  const requestVersion = ++authRequestVersion;
  try {
    if (!email || !password) {
      throw new Error('Email et mot de passe sont requis');
    }

    const trimmedEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      throw new Error('Veuillez entrer un email valide');
    }

    const response = await apiClient.post('/login', { email: trimmedEmail, password });

    if (!response.data || !response.data.token || !response.data.user) {
      throw new Error('Réponse serveur invalide - données manquantes');
    }

    const { token, user } = response.data;
    if (requestVersion !== authRequestVersion) {
      throw new Error('Cette tentative de connexion a été annulée.');
    }

    const now = Date.now().toString();
    await AsyncStorage.multiSet([
      ['userData', JSON.stringify(user)],
      ['userId', user.id.toString()],
      [LOGIN_TIMESTAMP_KEY, now]
    ]);

    if (requestVersion !== authRequestVersion) {
      throw new Error('Cette tentative de connexion a été annulée.');
    }
    await setAuthToken(token);
    return { token, user };

  } catch (error) {
    let errorMessage = 'Erreur lors de la connexion';
    
    if (axios.isAxiosError(error)) {
      if (error.response) {
        errorMessage = error.response.data?.message || 
                       error.response.data?.error || 
                       `Erreur serveur (${error.response.status})`;
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Délai de connexion dépassé';
      } else if (error.message.includes('Network Error')) {
        errorMessage = 'Erreur réseau - Vérifiez votre connexion internet';
      }
    } else {
      errorMessage = error.message || errorMessage;
    }

    throw new Error(errorMessage);
  }
};

export const isLoggedIn = async () => {
  const token = await getAuthToken();
  if (!token) return false;

  const loginTimestamp = await AsyncStorage.getItem(LOGIN_TIMESTAMP_KEY);
  if (!loginTimestamp) return false;

  const elapsed = Date.now() - parseInt(loginTimestamp, 10);
  if (elapsed >= SESSION_DURATION) {
    await logoutUser();
    return false;
  }

  return true;
};

export const getCurrentUser = async () => {
  try {
    const userData = await AsyncStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
};

export const logoutUser = async () => {
  authRequestVersion += 1;
  try {
    await clearAuthToken();
    await AsyncStorage.multiRemove(['userData', 'userId', LOGIN_TIMESTAMP_KEY]);
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
};

export { apiClient, getAuthToken };
