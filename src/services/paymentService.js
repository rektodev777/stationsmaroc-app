import { apiClient } from './authService';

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
        const response = await apiClient.get('/paiements');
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
        // The endpoint should be generalized if it's for both suppliers and customers
        const response = await apiClient.get(`/${entityType}/pending-debts`);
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
        const response = await apiClient.get(`/paiements/${id}`);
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
        const response = await apiClient.post('/paiements', paymentData);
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
        // Use POST with _method for updates if backend requires it, otherwise PUT
        const response = await apiClient.post(`/paiements/${id}`, { ...paymentData, _method: 'PUT' });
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
        const response = await apiClient.delete(`/paiements/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression du paiement');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression du paiement', navigation);
    }
};
