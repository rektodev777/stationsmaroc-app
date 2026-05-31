import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/transfers`;

const getAuthHeader = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getTransfers = async () => {
    try {
        const headers = await getAuthHeader();
        const response = await axios.get(API_URL, { headers });

        return {
            success: true,
            data: response.data.data || response.data
        };
    } catch (error) {
        console.error('Error fetching transfers:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Failed to load transfers'
        };
    }
};

export const getTransferById = async (id) => {
    try {
        const headers = await getAuthHeader();
        const response = await axios.get(`${API_URL}/${id}`, { headers });

        return {
            success: true,
            data: response.data.data || response.data
        };
    } catch (error) {
        console.error('Error fetching transfer:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Transfer not found'
        };
    }
};

export const createTransfer = async (transferData) => {
    try {
        const headers = {
            ...(await getAuthHeader()),
            'Content-Type': 'multipart/form-data',
        };

        const formData = new FormData();

        // Conversion du montant en nombre
        const amount = Number(transferData.amount);
        if (isNaN(amount)) {
            throw new Error('Montant invalide');
        }


        // Ajout des champs de base
        formData.append('amount', amount);
        formData.append('date', transferData.date);
        formData.append('note', transferData.note || '');

        // Gestion de la pièce jointe
        if (transferData.piece_jointe) {
            const fileExtension = transferData.piece_jointe.uri.split('.').pop().toLowerCase();
            const fileName = transferData.piece_jointe.name || `transfer_${Date.now()}.${fileExtension}`;

            formData.append('piece_jointe', {
                uri: transferData.piece_jointe.uri,
                name: fileName,
                type: transferData.piece_jointe.type || `image/${fileExtension}`,
            });
        }

        const response = await axios.post(API_URL, formData, { headers });

        return {
            success: true,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        console.error('Error creating transfer:', error.response?.data || error.message);
        return {
            success: false,
            errors: error.response?.data?.errors || {},
            message: error.response?.data?.message || 'Échec de la création du transfert'
        };
    }
};

export const updateTransfer = async (id, transferData) => {
    try {
        const headers = {
            ...(await getAuthHeader()),
            'Content-Type': 'multipart/form-data',
        };

        const formData = new FormData();
        formData.append('_method', 'PUT');

        // Conversion du montant en nombre
        const amount = Number(transferData.amount);
        if (isNaN(amount)) {
            throw new Error('Montant invalide');
        }

        // Ajout des champs de base
        formData.append('amount', amount);
        formData.append('date', transferData.date);
        formData.append('note', transferData.note || '');

        // Gestion de la pièce jointe
        if (transferData.piece_jointe === null) {
            formData.append('remove_piece_jointe', '1');
        } else if (transferData.piece_jointe) {
            const fileExtension = transferData.piece_jointe.uri.split('.').pop().toLowerCase();
            const fileName = transferData.piece_jointe.name || `transfer_${Date.now()}.${fileExtension}`;

            formData.append('piece_jointe', {
                uri: transferData.piece_jointe.uri,
                name: fileName,
                type: transferData.piece_jointe.type || `image/${fileExtension}`,
            });
        }

        const response = await axios.post(`${API_URL}/${id}`, formData, { headers });

        return {
            success: true,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        console.error('Error updating transfer:', error.response?.data || error.message);
        return {
            success: false,
            errors: error.response?.data?.errors || {},
            message: error.response?.data?.message || 'Échec de la mise à jour du transfert'
        };
    }
};

export const deleteTransfer = async (id) => {
    try {
        const headers = await getAuthHeader();
        const response = await axios.delete(`${API_URL}/${id}`, { headers });

        return {
            success: true,
            message: response.data?.message || 'Transfer deleted successfully',
            data: response.data?.data || null
        };
    } catch (error) {
        console.error('Error deleting transfer:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Failed to delete transfer'
        };
    }
};