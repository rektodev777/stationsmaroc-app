import { apiClient } from './authService';

const API_URL = '/statistics';

export const getStatistics = async () => {
  const response = await apiClient.get(API_URL);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur serveur');
  return response.data.data || {};
};
