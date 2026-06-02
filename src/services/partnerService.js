import { apiClient } from './authService';

const API_URL = '/partners';

export const getPartners = async () => {
  const response = await apiClient.get(API_URL);
  if (!response.data?.success) throw new Error(response.data?.message || 'Erreur serveur');
  return response.data.data || [];
};

export const getPartner = async (id) => {
  const response = await apiClient.get(`${API_URL}/${id}`);
  if (!response.data?.success) throw new Error(response.data?.message || 'Partenaire non trouvé');
  return response.data.data;
};

export const createPartner = async (data) => {
  const formData = new FormData();
  Object.keys(data).forEach(key => {
    if (key === 'logo' && data[key]?.uri) {
      formData.append('logo', { uri: data[key].uri, name: data[key].name || 'logo.jpg', type: data[key].type || 'image/jpeg' });
    } else if (data[key] !== undefined && data[key] !== null) {
      formData.append(key, data[key]);
    }
  });
  const response = await apiClient.post(API_URL, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  if (!response.data?.success) throw new Error(response.data?.message || 'Échec création');
  return response.data;
};

export const updatePartner = async (id, data) => {
  const formData = new FormData();
  formData.append('_method', 'PUT');
  Object.keys(data).forEach(key => {
    if (key === 'logo' && data[key]?.uri) {
      formData.append('logo', { uri: data[key].uri, name: data[key].name || 'logo.jpg', type: data[key].type || 'image/jpeg' });
    } else if (data[key] !== undefined && data[key] !== null) {
      formData.append(key, data[key]);
    }
  });
  const response = await apiClient.post(`${API_URL}/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  if (!response.data?.success) throw new Error(response.data?.message || 'Échec mise à jour');
  return response.data;
};

export const deletePartner = async (id) => {
  const response = await apiClient.delete(`${API_URL}/${id}`);
  if (!response.data?.success) throw new Error(response.data?.message || 'Échec suppression');
  return response.data;
};
