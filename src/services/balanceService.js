import axios from 'axios';
import { apiClient } from './authService';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/balances`;

const getAuthHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    };
};

const handleApiError = (error, defaultMessage, navigation) => {
    console.error('API Error:', error);

    const errorMessage = error?.response?.data?.message || error.message || defaultMessage;

    if (error?.response?.status === 401 && navigation) {
        navigation.navigate('Login');
    }

    throw new Error(errorMessage);
};

// Obtenir balance
export const getBalance = async (navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(`${API_URL}`, { headers });

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Balance non trouvée');
        }

        return response.data?.data;
    } catch (error) {
        return handleApiError(error, 'Erreur lors du chargement de la balance', navigation);
    }
};