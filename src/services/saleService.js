import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/sales`;

// Standardized helpers
const getAuthHeaders = async (isMultipart = false) => {
    const token = await AsyncStorage.getItem('userToken');
    const headers = { Authorization: token ? `Bearer ${token}` : '' };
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
    throw error; // Rethrow for the caller to handle response details
};

// FormData builder utility
const createSaleFormData = (data) => {
    const formData = new FormData();

    // Append main fields
    formData.append('start_date', data.start_date);
    formData.append('end_date', data.end_date);
    formData.append('total_sales_amount', data.total_sales_amount.toString());
    formData.append('total_tpe_amount', data.total_tpe_amount.toString());

    // Append user IDs
    if (Array.isArray(data.user_ids)) {
        data.user_ids.forEach(id => formData.append('user_ids[]', id));
    }

    // Append sale items (products)
    if (Array.isArray(data.items)) {
        data.items.forEach((item, index) => {
            formData.append(`items[${index}][product_id]`, item.product_id);
            formData.append(`items[${index}][quantity]`, item.quantity.toString());
            formData.append(`items[${index}][price]`, item.price.toString());
        });
    }
    
    // Append credit sales
    if (Array.isArray(data.credits)) {
        data.credits.forEach((credit, index) => {
            formData.append(`credits[${index}][client_id]`, credit.client_id);
            formData.append(`credits[${index}][amount]`, credit.amount.toString());
            if (credit.attachment) {
                formData.append(`credits[${index}][attachment]`, {
                    uri: credit.attachment.uri,
                    name: credit.attachment.name || `credit_${index}.jpg`,
                    type: credit.attachment.type || 'image/jpeg',
                });
            }
        });
    }

    // Append TPE attachments
    if (Array.isArray(data.tpe_attachments)) {
        data.tpe_attachments.forEach((file, index) => {
            if (file.uri) {
                 formData.append(`tpe_attachments[${index}]`, {
                    uri: file.uri,
                    name: file.name || `tpe_${index}.jpg`,
                    type: file.type || 'image/jpeg',
                });
            }
        });
    }

    return formData;
};

// API Functions
export const getSales = async (navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(API_URL, { headers });
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des ventes', navigation);
    }
};

export const getSaleById = async (id, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération de la vente', navigation);
    }
};

export const createSale = async (saleData, navigation) => {
    try {
        const formData = createSaleFormData(saleData);
        const { headers } = await getAuthHeaders(true);
        const response = await axios.post(API_URL, formData, { headers });
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création de la vente', navigation);
    }
};

export const updateSale = async (id, saleData, navigation) => {
    try {
        const formData = createSaleFormData(saleData);
        formData.append('_method', 'PUT'); // Method spoofing for files
        const { headers } = await getAuthHeaders(true);
        const response = await axios.post(`${API_URL}/${id}`, formData, { headers });
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour de la vente', navigation);
    }
};

export const deleteSale = async (id, navigation) => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.delete(`${API_URL}/${id}`, { headers });
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression de la vente', navigation);
    }
};
