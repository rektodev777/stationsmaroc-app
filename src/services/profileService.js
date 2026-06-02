import { apiClient } from './authService';

const handleApiError = (error, defaultMessage) => {
    console.error('API Error:', error);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getProfile = async () => {
    try {
        const response = await apiClient.get('/profile');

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
