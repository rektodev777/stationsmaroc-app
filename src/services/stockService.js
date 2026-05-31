import axios from 'axios';
import { API_ENDPOINT } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${API_ENDPOINT}/stocks`;

export const getStocks = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await axios.get(API_URL, { headers });

        return response.data;
    } catch (error) {
        console.error('Erreur lors du chargement des catégories :', error);
        return [];
    }
};
