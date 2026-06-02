import { apiClient } from './authService';

const handleApiError = (error, defaultMessage) => {
    console.error('API Error:', error);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getRoles = async () => {
    try {
        const response = await apiClient.get('/roles');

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
        const response = await apiClient.get(`/roles/${id}`);

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Borne non trouvée');
        }

        return response.data.data || null;
    } catch (error) {
        console.error('API getBorne error:', error);
        throw error;
    }
};