import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/purchases`;

const getAuthHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    };
};

const handleApiError = (error, defaultMessage, navigation) => {
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;

    if (error.response?.status === 401 && navigation) {
        navigation.navigate('Login');
    }

    throw error; // Rethrow for the caller to handle
};

export const getPurchases = async (navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(API_URL, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Invalid server response');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des achats', navigation);
    }
};

export const getPurchaseById = async (id, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Achat non trouvé');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération de l\'achat', navigation);
    }
};

export const createPurchase = async (purchaseData, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.post(API_URL, purchaseData, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création de l\'achat', navigation);
    }
};

export const updatePurchase = async (id, purchaseData, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.put(`${API_URL}/${id}`, purchaseData, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour de l\'achat', navigation);
    }
};

export const deletePurchase = async (id, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.delete(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression de l\'achat', navigation);
    }
};
