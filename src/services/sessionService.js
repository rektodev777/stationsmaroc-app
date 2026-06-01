import { apiClient } from './authService';

const API_URL = '/sessions';

export const getSessions = async () => {
  const response = await apiClient.get(API_URL);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur serveur');
  return response.data.data || [];
};

export const terminateSession = async (id) => {
  const response = await apiClient.delete(`${API_URL}/${id}`);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur');
  return response.data;
};
