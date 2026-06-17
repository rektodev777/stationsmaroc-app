import { apiClient } from './authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ENDPOINT } from '../constants';

const handleApiError = (error, defaultMessage) => {
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    throw new Error(errorMessage);
};

export const getCustomers = async () => {
    try {
        const response = await apiClient.get('/customers');
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Invalid server response');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des clients');
    }
};

export const getCustomerById = async (id) => {
    try {
        const response = await apiClient.get(`/customers/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Client non trouvé');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération du client');
    }
};

export const createCustomer = async (customerData) => {
    try {
        const response = await apiClient.post('/customers', customerData);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création du client');
    }
};

export const updateCustomer = async (id, customerData) => {
    try {
        const response = await apiClient.put(`/customers/${id}`, customerData);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour du client');
    }
};

export const deleteCustomer = async (id) => {
    try {
        const response = await apiClient.delete(`/customers/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression du client');
    }
};

// Dans customerService.js - version avec fallback
export const generateInvoice = async (customerId, month, year) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const url = `${API_ENDPOINT}/customers/${customerId}/invoice?month=${month}&year=${year}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/pdf',
            },
        });

        // Vérifier le type de contenu
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            // Vérifier si c'est une erreur "pas de données"
            if (errorData.message && errorData.message.includes('Aucune transaction')) {
                throw new Error('Aucune transaction trouvée pour la période sélectionnée. Veuillez choisir une autre période.');
            }
            throw new Error(errorData.message || 'Erreur lors de la génération de la facture');
        }

        if (!response.ok) {
            throw new Error('Erreur lors de la génération de la facture');
        }

        const blob = await response.blob();

        if (!blob || blob.size === 0) {
            throw new Error('Le PDF généré est vide');
        }

        return blob;
    } catch (error) {
        console.error('Erreur génération facture:', error);
        throw error;
    }
};