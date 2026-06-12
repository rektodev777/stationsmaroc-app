import { apiClient } from './authService';

export const getSubCategories = async () => {
    try {
        const response = await apiClient.get('/subcategories');
        const d = response.data.data || {};
        return {
            success: true,
            subCategories: Array.isArray(d.subCategories) ? d.subCategories : [],
            categories:    Array.isArray(d.categories)    ? d.categories    : [],
        };
    } catch (error) {
        return {
            success: false,
            subCategories: [],
            categories: [],
            message: error.response?.data?.message || 'Erreur de chargement des sous-catégories'
        };
    }
};

export const getSubCategoryById = async (id) => {
    try {
        const response = await apiClient.get(`/subcategories/${id}`);
        return {
            success: true,
            data: response.data.data
        };
    } catch (error) {
        console.error('Erreur lors du chargement de la sous-catégorie:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Sous-catégorie introuvable'
        };
    }
};

export const createSubCategory = async (formData) => {
    try {
        const response = await apiClient.post('/subcategories', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (!response.data?.success) {
            throw new Error(response.data?.message || 'Échec de la création');
        }

        return response.data;
    } catch (error) {
        console.error('Erreur lors de la création:', error);
        return {
            success: false,
            errors: error.response?.data?.errors || {},
            message: error.response?.data?.message || 'Erreur lors de la création'
        };
    }
};

export const updateSubCategory = async (id, formData) => {
    try {
        // Pour Laravel qui attend PUT via POST avec _method
        formData.append('_method', 'PUT');

        const response = await apiClient.post(`/subcategories/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });

        return {
            success: true,
            data: response.data.data
        };
    } catch (error) {
        console.error('Erreur lors de la mise à jour:', error);
        return {
            success: false,
            errors: error.response?.data?.errors || {},
            message: error.response?.data?.message || 'Erreur lors de la mise à jour'
        };
    }
};

// export const updateSubCategory = async (id, formData) => {
//     try {
//         const headers = {
//             ...(await getAuthHeaders()),
//             'Content-Type': 'multipart/form-data',
//         };

//         // Pour Laravel qui attend PUT via POST avec _method
//         const data = new FormData();
//         for (let key in formData) {
//             data.append(key, formData[key]);
//         }
//         data.append('_method', 'PUT');

//         const response = await axios.post(`${API_URL}/${id}`, data, { headers });

//         return {
//             success: true,
//             data: response.data.data
//         };
//     } catch (error) {
//         console.error('Erreur lors de la mise à jour:', error);
//         return {
//             success: false,
//             errors: error.response?.data?.errors || {},
//             message: error.response?.data?.message || 'Erreur lors de la mise à jour'
//         };
//     }
// };

export const deleteSubCategory = async (id) => {
    try {
        const response = await apiClient.delete(`/subcategories/${id}`);

        return {
            success: true,
            message: response.data?.message || 'Sous-catégorie supprimée avec succès',
            data: response.data?.data || null
        };
    } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Erreur lors de la suppression'
        };
    }
};