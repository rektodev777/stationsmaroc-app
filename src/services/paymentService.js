import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/paiements`;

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

export const getPayments = async (navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(API_URL, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Réponse serveur invalide');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération des paiements', navigation);
    }
};

export const getPendingDebts = async (entityType, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        // The endpoint should be generalized if it's for both suppliers and customers
        const response = await axios.get(`${API_ENDPOINT}/${entityType}/pending-debts`, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Réponse serveur invalide');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, `Erreur lors de la récupération des dettes en attente pour ${entityType}`, navigation);
    }
};

export const getPaymentById = async (id, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Paiement non trouvé');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération du paiement', navigation);
    }
};

export const createPayment = async (paymentData, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.post(API_URL, paymentData, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création du paiement');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création du paiement', navigation);
    }
};

export const updatePayment = async (id, paymentData, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        // Use POST with _method for updates if backend requires it, otherwise PUT
        const response = await axios.post(`${API_URL}/${id}`, { ...paymentData, _method: 'PUT' }, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour du paiement');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour du paiement', navigation);
    }
};

export const deletePayment = async (id, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.delete(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression du paiement');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression du paiement', navigation);
    }
};
