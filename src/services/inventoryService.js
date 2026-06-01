import { apiClient } from './authService';

const API_URL = '/inventories';

export const getInventories = async () => {
  const response = await apiClient.get(API_URL);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur serveur');
  return response.data.data || [];
};

export const updateInventory = async (id, data) => {
  const response = await apiClient.put(`${API_URL}/${id}`, data);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur mise à jour');
  return response.data;
};
