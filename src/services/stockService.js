import { apiClient } from './authService';

export const getStocks = async () => {
    try {
        const response = await apiClient.get('/stocks');

        return response.data;
    } catch (error) {
        console.error('Erreur lors du chargement des catégories :', error);
        return [];
    }
};
