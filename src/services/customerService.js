import { apiClient } from './authService';

const handleApiError = (error, defaultMessage) => {
    // The apiClient interceptor will handle 401s if navigation is configured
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
        return response.data; // Return the whole {success, message, data} object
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
