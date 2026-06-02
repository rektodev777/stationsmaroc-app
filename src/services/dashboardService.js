import { apiClient } from './authService';

const handleApiError = (error, defaultMessage) => {
    let msg = defaultMessage;
    if (error && error.response && error.response.data && error.response.data.message) {
        msg = error.response.data.message;
    } else if (error && error.message) {
        msg = error.message;
    }
    throw new Error(msg);
};

export const getDashboardData = async() => {
    try {
        const response = await apiClient.get('/dashboard');
        if (!response.data || !response.data.success) {
            throw new Error((response.data && response.data.message) || 'Erreur dashboard');
        }
        return response.data.data;
    } catch (error) {
        return handleApiError(error, 'Erreur chargement dashboard');
    }
};