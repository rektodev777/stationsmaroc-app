import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/roles`;

const getAuthHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const handleApiError = (error, defaultMessage) => {
    console.error('API Error:', error);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getRoles = async () => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(API_URL, { headers });

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Réponse serveur invalide');
        }

        return response.data.data || [];
    } catch (error) {
        return handleApiError(error, 'Erreur lors du chargement des bornes');
    }
};

export const getRole = async (id) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/${id}`, { headers });

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Borne non trouvée');
        }

        return response.data.data || null;
    } catch (error) {
        console.error('API getBorne error:', error);
        throw error;
    }
};