import { apiClient } from './authService';

const handleApiError = (error, defaultMessage, navigation) => {
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;

    if (error.response?.status === 401 && navigation) {
        navigation.navigate('Login');
    }

    throw error; // Rethrow for the caller to handle, allows access to response details
};

// A utility to create FormData from an object, including handling image files
const createProductFormData = (data) => {
    const formData = new FormData();
    
    Object.keys(data).forEach(key => {
        if (key === 'image' && data.image) {
            // If image is a file object (from file picker)
            if (data.image.uri && !data.image.isFromServer) {
                const file = {
                    uri: data.image.uri,
                    name: data.image.name || 'photo.jpg',
                    type: data.image.type || 'image/jpeg',
                };
                formData.append('image', file);
            }
            // If image is null or just a URL from server, it might be handled by remove_image
        } else if (data[key] !== null && data[key] !== undefined) {
            formData.append(key, data[key]);
        }
    });

    return formData;
};

export const getProducts = async (navigation, activeOnly = false) => {
    try {
        const url = activeOnly ? '/products/active' : '/products';
        const response = await apiClient.get(url);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Invalid server response');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des produits', navigation);
    }
};

export const getProductById = async (id, navigation) => {
    try {
        const response = await apiClient.get(`/products/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Produit non trouvé');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération du produit', navigation);
    }
};

export const createProduct = async (productData, navigation) => {
    try {
        const formData = createProductFormData(productData);
        const response = await apiClient.post('/products', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création du produit', navigation);
    }
};

export const updateProduct = async (id, productData, navigation) => {
    try {
        const formData = createProductFormData(productData);
        formData.append('_method', 'PUT');

        const response = await apiClient.post(`/products/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour du produit', navigation);
    }
};

export const deleteProduct = async (id, navigation) => {
    try {
        const response = await apiClient.delete(`/products/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression du produit', navigation);
    }
};
