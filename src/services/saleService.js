import { apiClient } from './authService';

const handleApiError = (error, defaultMessage, navigation) => {
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || defaultMessage;
    if (error.response?.status === 401 && navigation) {
        navigation.navigate('Login');
    }
    throw error;
};

const createSaleFormData = (data) => {
    const formData = new FormData();

    formData.append('dateDebut', data.dateDebut);
    formData.append('dateFin', data.dateFin);

    data.userIds.forEach(id => formData.append('user[]', id));

    formData.append('nbVentesTPE', String(data.nbVentesTPE));
    formData.append('total', String(data.total));
    formData.append('nbCredits', String(data.nbCredits));

    if (Array.isArray(data.tpeAttachments)) {
        data.tpeAttachments.forEach((file, index) => {
            if (file.existingImage) {
                formData.append(`tpe_payments[${index}][existing_image]`, file.existingImage);
                return;
            }
            if (file.uri) {
                const upload = {
                    uri: file.uri,
                    name: file.name || `tpe_${index}.jpg`,
                    type: file.type || 'image/jpeg',
                };
                formData.append(`piece_jointe[${index}]`, upload);
                formData.append(`tpe_payments[${index}][piece_jointe]`, upload);
            }
        });
    }
    if (Array.isArray(data.products)) {
        data.products.forEach((product, pIdx) => {
            formData.append(`products[${pIdx}][id]`, product.id);
            if (product.quantity) {
                formData.append(`products[${pIdx}][quantity]`, String(product.quantity));
            }
            if (Array.isArray(product.bornes)) {
                product.bornes.forEach((borne, bIdx) => {
                    formData.append(`products[${pIdx}][bornes][${bIdx}][id]`, borne.id);
                    formData.append(`products[${pIdx}][bornes][${bIdx}][quantity]`, String(borne.quantity));
                    if (borne.image?.uri) {
                        formData.append(`products[${pIdx}][bornes][${bIdx}][images]`, {
                            uri: borne.image.uri,
                            name: borne.image.name || `borne_${bIdx}.jpg`,
                            type: borne.image.type || 'image/jpeg',
                        });
                    }
                });
            }
        });
    }

    if (Array.isArray(data.credits)) {
        data.credits.forEach((credit, cIdx) => {
            if (credit.id) {
                formData.append(`credits[${cIdx}][id]`, credit.id);
            }
            formData.append(`credits[${cIdx}][client]`, credit.client);
            formData.append(`credits[${cIdx}][montant]`, String(credit.montant));
            if (credit.attachment?.uri) {
                formData.append(`credits[${cIdx}][piece_jointe]`, {
                    uri: credit.attachment.uri,
                    name: credit.attachment.name || `credit_${cIdx}.jpg`,
                    type: credit.attachment.type || 'image/jpeg',
                });
            }
        });
    }

    return formData;
};

export const getSales = async (navigation) => {
    try {
        const response = await apiClient.get('/sales');
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data.data || [];
    } catch (error) {
        handleApiError(error, 'Erreur lors du chargement des ventes', navigation);
    }
};

export const getSaleById = async (id, navigation) => {
    try {
        const response = await apiClient.get(`/sales/${id}`);
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la récupération de la vente', navigation);
    }
};

export const createSale = async (saleData, navigation) => {
    try {
        const formData = createSaleFormData(saleData);
        const response = await apiClient.post('/sales', formData);
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la création de la vente', navigation);
    }
};

export const updateSale = async (id, saleData, navigation) => {
    try {
        const formData = createSaleFormData(saleData);
        formData.append('_method', 'PUT');
        const response = await apiClient.post(`/sales/${id}`, formData);
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la mise à jour de la vente', navigation);
    }
};

export const deleteSale = async (id, navigation) => {
    try {
        const response = await apiClient.delete(`/sales/${id}`);
        if (!response.data?.success) throw new Error(response.data?.message);
        return response.data;
    } catch (error) {
        handleApiError(error, 'Erreur lors de la suppression de la vente', navigation);
    }
};
