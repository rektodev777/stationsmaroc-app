import { apiClient } from './authService';

const handleApiError = (error, defaultMessage, navigation) => {
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;

    if (error.response?.status === 401 && navigation) {
        navigation.navigate('Login');
    }

    throw error;
};

// A utility to create FormData from an object, including handling image files
const createProductFormData = (data) => {
    const formData = new FormData();

    Object.keys(data).forEach(key => {
        if (key === 'image' && data.image) {
            // Si c'est une nouvelle image (pas du serveur)
            if (data.image.uri && !data.image.isFromServer) {
                const file = {
                    uri: data.image.uri,
                    name: data.image.name || 'photo.jpg',
                    type: data.image.type || 'image/jpeg',
                };
                formData.append('image', file);
            }
        } else if (key === 'remove_image' && data.remove_image) {
            // Suppression explicite de l'image
            formData.append('remove_image', '1');
        } else if (key === 'bornes' && Array.isArray(data[key])) {
            // Les bornes sont un tableau - vider d'abord le tableau
            if (data[key].length > 0) {
                data[key].forEach(val => formData.append('bornes[]', val));
            } else {
                // Si tableau vide, envoyer un tableau vide
                formData.append('bornes', '');
            }
        } else if (data[key] !== null && data[key] !== undefined) {
            // Tous les autres champs
            if (key !== 'image') { // image est déjà géré
                formData.append(key, data[key]);
            }
        }
    });

    return formData;
};

export const getProducts = async (navigation, activeOnly = false) => {
    try {
        const url = activeOnly ? '/products/active' : '/products';
        const response = await apiClient.get(url);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Invalid server response');
        }
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des produits', navigation);
    }
};

export const getProductById = async (id, navigation) => {
    try {
        const response = await apiClient.get(`/products/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Produit non trouvé');
        }
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération du produit', navigation);
    }
};

export const createProduct = async (productData, navigation) => {
    try {
        // Nettoyer les données pour l'upload
        const cleanData = { ...productData };

        // Si l'image est du serveur ou undefined, on la retire
        if (cleanData.image && cleanData.image.isFromServer) {
            delete cleanData.image;
        }
        if (!cleanData.image) {
            delete cleanData.image;
        }

        // S'assurer que bornes est toujours un tableau
        if (!cleanData.bornes) {
            cleanData.bornes = [];
        }

        // Convertir les boolean en string pour FormData
        cleanData.active = cleanData.active ? '1' : '0';
        cleanData.borne_active = cleanData.borne_active ? '1' : '0';

        const formData = createProductFormData(cleanData);
        const response = await apiClient.post('/products', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 30000,
        });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création du produit', navigation);
    }
};

export const updateProduct = async (id, productData, navigation) => {
    try {
        // Nettoyer les données pour l'upload
        const cleanData = { ...productData };

        // Gérer l'image
        if (cleanData.remove_image) {
            // Suppression : on garde remove_image et on retire l'image
            delete cleanData.image;
        } else if (cleanData.image && cleanData.image.isFromServer) {
            // Image existante : on ne l'envoie pas
            delete cleanData.image;
            delete cleanData.remove_image;
        } else if (!cleanData.image) {
            // Pas d'image
            delete cleanData.remove_image;
        }
        // Si c'est une nouvelle image (avec uri), on la garde

        // S'assurer que bornes est toujours un tableau
        if (!cleanData.bornes) {
            cleanData.bornes = [];
        }

        // Convertir les boolean en string pour FormData
        cleanData.active = cleanData.active ? '1' : '0';
        cleanData.borne_active = cleanData.borne_active ? '1' : '0';

        const formData = createProductFormData(cleanData);
        const response = await apiClient.post(`/products/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 30000,
        });
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la mise à jour');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour du produit', navigation);
    }
};

export const deleteProduct = async (id, navigation) => {
    try {
        const response = await apiClient.delete(`/products/${id}`);
        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la suppression');
        }
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression du produit', navigation);
    }
};