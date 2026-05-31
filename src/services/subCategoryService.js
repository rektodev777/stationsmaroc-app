import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/subcategories`;

const getAuthHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
    };
};

export const getSubCategories = async () => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(API_URL, { headers });
        return response.data.data;
    } catch (error) {
        console.error('Erreur lors du chargement des sous-catégories:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Erreur de chargement des sous-catégories'
        };
    }
};

export const getSubCategoryById = async (id) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/${id}`, { headers });
        return {
            success: true,
            data: response.data.data
        };
    } catch (error) {
        console.error('Erreur lors du chargement de la sous-catégorie:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Sous-catégorie introuvable'
        };
    }
};

export const createSubCategory = async (formData) => {
    try {
        const headers = {
            ...(await getAuthHeaders()),
            'Content-Type': 'multipart/form-data',
        };

        const response = await axios.post(API_URL, formData, { headers });

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }

        return response.data;
    } catch (error) {
        console.error('Erreur lors de la création:', error);
        return {
            success: false,
            errors: error.response?.data?.errors || {},
            message: error.response?.data?.message || 'Erreur lors de la création'
        };
    }
};

export const updateSubCategory = async (id, formData) => {
    try {
        const headers = {
            ...(await getAuthHeaders()),
            'Content-Type': 'multipart/form-data',
        };

        // Pour Laravel qui attend PUT via POST avec _method
        formData.append('_method', 'PUT');

        const response = await axios.post(`${API_URL}/${id}`, formData, { headers });

        return {
            success: true,
            data: response.data.data
        };
    } catch (error) {
        console.error('Erreur lors de la mise à jour:', error);
        return {
            success: false,
            errors: error.response?.data?.errors || {},
            message: error.response?.data?.message || 'Erreur lors de la mise à jour'
        };
    }
};

// export const updateSubCategory = async (id, formData) => {
//     try {
//         const headers = {
//             ...(await getAuthHeaders()),
//             'Content-Type': 'multipart/form-data',
//         };

//         // Pour Laravel qui attend PUT via POST avec _method
//         const data = new FormData();
//         for (let key in formData) {
//             data.append(key, formData[key]);
//         }
//         data.append('_method', 'PUT');

//         const response = await axios.post(`${API_URL}/${id}`, data, { headers });

//         return {
//             success: true,
//             data: response.data.data
//         };
//     } catch (error) {
//         console.error('Erreur lors de la mise à jour:', error);
//         return {
//             success: false,
//             errors: error.response?.data?.errors || {},
//             message: error.response?.data?.message || 'Erreur lors de la mise à jour'
//         };
//     }
// };

export const deleteSubCategory = async (id) => {
    try {
        const headers = await getAuthHeaders();
        const response = await axios.delete(`${API_URL}/${id}`, { headers });

        return {
            success: true,
            message: response.data?.message || 'Sous-catégorie supprimée avec succès',
            data: response.data?.data || null
        };
    } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Erreur lors de la suppression'
        };
    }
};