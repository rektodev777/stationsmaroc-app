import { apiClient } from './authService';

const handleApiError = (error, defaultMessage) => {
    // The apiClient interceptor will handle 401s if navigation is configured
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getCharges = async () => {
    try {
        const response = await apiClient.get('/charges');
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Invalid server response');
        }
        return response.data.data || []; // Ensure returning an array
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des charges');
    }
};

export const getChargeById = async (id) => {
    try {
        const response = await apiClient.get(`/charges/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Charge non trouvée');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération de la charge');
    }
};

export const createCharge = async (chargeData) => {
    try {
        const response = await apiClient.post('/charges', chargeData);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création de la charge');
        }
        return response.data; // Return the whole {success, message, data} object
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création de la charge');
    }
};

export const updateCharge = async (id, chargeData) => {
    try {
        // Note: The PHP backend uses PUT for this route.
        const response = await apiClient.put(`/charges/${id}`, chargeData);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour de la charge');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour de la charge');
    }
};

export const deleteCharge = async (id) => {
    try {
        const response = await apiClient.delete(`/charges/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression de la charge');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression de la charge');
    }
};
