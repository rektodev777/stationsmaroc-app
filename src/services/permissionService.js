import { apiClient } from './authService';

const API_URL = '/permissions';

export const getPermissions = async () => {
  const response = await apiClient.get(API_URL);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur serveur');
  return response.data.data || [];
};

export const getPermission = async (id) => {
  const response = await apiClient.get(`${API_URL}/${id}`);
  if (!response.data?.success) throw new Error(response.data?.message || 'Permission non trouvée');
  return response.data.data;
};

export const createPermission = async (data) => {
  const response = await apiClient.post(API_URL, data);
  if (!response.data?.success) throw new Error(response.data?.message || 'Échec création');
  return response.data;
};

export const updatePermission = async (id, data) => {
  const response = await apiClient.put(`${API_URL}/${id}`, data);
  if (!response.data?.success) throw new Error(response.data?.message || 'Échec mise à jour');
  return response.data;
};

export const deletePermission = async (id) => {
  const response = await apiClient.delete(`${API_URL}/${id}`);
  if (!response.data?.success) throw new Error(response.data?.message || 'Échec suppression');
  return response.data;
};
