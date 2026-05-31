import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/profile`;

const getAuthHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const handleApiError = (error, defaultMessage) => {
    console.error('API Error:', error);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getProfile = async () => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(API_URL, { headers });

        const data = response.data;

        if (!data || typeof data !== 'object') {
            throw new Error('Profil invalide ou introuvable');
        }

        return {
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone,
            roles: data.roles?.map(role => role.name) || []
        };
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération du profil');
    }
};
