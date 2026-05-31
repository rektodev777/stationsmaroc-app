import { apiClient } from './authService';
import { API_ENDPOINT } from '../constants';

const API_URL = `${API_ENDPOINT}/transactions`;

/**
 * Gère les erreurs d'appel API de manière centralisée
 */
const handleApiError = (error, defaultMessage, navigation) => {
    console.error('API Error:', error);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;

    if (error.response?.status === 401 && navigation) {
        navigation.navigate('Login');
    }

    throw new Error(errorMessage);
};

/**
 * Récupère toutes les transactions
 */
export const getTransactions = async (navigation) => {
    try {
        const response = await apiClient.get(API_URL);

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Réponse du serveur invalide.');
        }

        return response.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des transactions.', navigation);
    }
};

/**
 * Récupère une seule transaction par son ID
 */
export const getTransactionById = async (id, navigation) => {
    try {
        const response = await apiClient.get(`${API_URL}/${id}`);

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Transaction non trouvée.');
        }

        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement de la transaction.', navigation);
    }
};

/**
 * Crée une nouvelle transaction
 */
export const createTransaction = async (transactionData, navigation) => {
    try {
        const response = await apiClient.post(API_URL, transactionData);
        return response.data.data;
    } catch (error) {
        console.error('Error creating transaction:', error);
        throw error;
    }
};

/**
 * Met à jour une transaction existante
 */
export const updateTransaction = async (id, updatedData, navigation) => {
    try {
        const response = await apiClient.put(`${API_URL}/${id}`, updatedData);

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Impossible de mettre à jour la transaction.');
        }

        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour de la transaction.', navigation);
    }
};

/**
 * Supprime une transaction
 */
export const deleteTransaction = async (transactionId, navigation) => {
    try {
        const response = await apiClient.delete(`${API_URL}/${transactionId}`);

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Impossible de supprimer la transaction.');
        }

        return response.data.message;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression de la transaction.', navigation);
    }
};