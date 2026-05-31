import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/products`;

const getAuthHeaders = async (isMultipart = false) => {
    const token = await AsyncStorage.getItem('userToken');
    const headers = {
        Authorization: token ? `Bearer ${token}` : '',
    };
    if (isMultipart) {
        headers['Content-Type'] = 'multipart/form-data';
    }
    return { headers };
};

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
        const url = activeOnly ? `${API_URL}/active` : API_URL;
        const { headers } = await getAuthHeaders();
        const response = await axios.get(url, { headers });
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
        const { headers } = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/${id}`, { headers });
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
        const { headers } = await getAuthHeaders(true);
        const response = await axios.post(API_URL, formData, { headers });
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

        const { headers } = await getAuthHeaders(true);
        const response = await axios.post(`${API_URL}/${id}`, formData, { headers });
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
        const { headers } = await getAuthHeaders();
        const response = await axios.delete(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression du produit', navigation);
    }
};
