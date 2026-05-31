import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ENDPOINT } from '../constants';

const getAuthHeaders = async() => {
    const token = await AsyncStorage.getItem('userToken');
    return { headers: token ? { Authorization: 'Bearer ' + token } : {} };
};

const handleApiError = (error, defaultMessage) => {
    let msg = defaultMessage;
    if (error && error.response && error.response.data && error.response.data.message) {
        msg = error.response.data.message;
    } else if (error && error.message) {
        msg = error.message;
    }
    throw new Error(msg);
};

export const getDashboardData = async() => {
    try {
        const { headers } = await getAuthHeaders();
        const response = await axios.get(API_ENDPOINT + '/dashboard', { headers });
        if (!response.data || !response.data.success) {
            throw new Error((response.data && response.data.message) || 'Erreur dashboard');
        }
        return response.data.data;
    } catch (error) {
        return handleApiError(error, 'Erreur chargement dashboard');
    }
};