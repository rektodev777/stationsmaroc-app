import { apiClient } from './authService';

const handleApiError = (error, defaultMessage) => {
    // The apiClient interceptor will handle 401s
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getCategories = async () => {
    try {
        const response = await apiClient.get('/categories');
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Invalid server response');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des catégories');
    }
};

export const getCategoryById = async (id) => {
    try {
        const response = await apiClient.get(`/categories/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Catégorie non trouvée');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération de la catégorie');
    }
};

export const createCategory = async (formData) => {
    try {
        const response = await apiClient.post('/categories', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création de la catégorie');
    }
};

export const updateCategory = async (id, formData) => {
    try {
        // The new backend should handle POST for updates with multipart/form-data
        const response = await apiClient.post(`/categories/${id}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour de la catégorie');
    }
};

export const deleteCategory = async (id) => {
    try {
        const response = await apiClient.delete(`/categories/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression de la catégorie');
    }
};
