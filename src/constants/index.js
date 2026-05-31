export const API_ENDPOINT = 'https://stationsmaroc.com/api/v1';

export const ROLES = {
    SYSADMIN: 'sysadmin',
    SUPERADMIN: 'superadmin',
    ADMIN: 'admin',
    GERANT: 'gerant',
    AGENT_SUPPORT: 'agent_support',
};

export const TRANSACTION_NATURES = [
    { value: 'achat', label: 'Achat' },
    { value: 'vente', label: 'Vente' },
    { value: 'charge', label: 'Charge' },
    { value: 'transfert', label: 'Transfert' },
    { value: 'paiement', label: 'Paiement' },
    { value: 'credit', label: 'Crédit' },
    { value: 'remboursement', label: 'Remboursement' },
];

export const PAYMENT_MODES = [
    { value: 'cash', label: 'Espèces' },
    { value: 'bank', label: 'Virement' },
    { value: 'cheque', label: 'Chèque' },
    { value: 'card', label: 'Carte bancaire' },
];

export const img = {
    logo: require('../../assets/logo.png'),
};