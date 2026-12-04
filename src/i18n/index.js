import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './locales/fr.json';
import en from './locales/en.json';

if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
        compatibilityJSON: 'v4',
        resources: { fr: { translation: fr }, en: { translation: en } },
        lng: 'fr', fallbackLng: 'fr', interpolation: { escapeValue: false }, returnNull: false,
    });
}

export const normalizeLanguage = value => {
    const language = String(value || '').toLowerCase().split(/[-_]/)[0];
    return language === 'en' || language === 'fr' ? language : null;
};

export const formatCurrency = (value, language = i18n.language) => {
    const amount = Number(value || 0);
    const formatted = new Intl.NumberFormat(language === 'en' ? 'en-US' : 'fr-FR', {
        minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(amount);
    return language === 'en' ? `MAD ${formatted}` : `${formatted} MAD`;
};

export const formatNumber = (value, language = i18n.language, digits = 2) => new Intl.NumberFormat(
    language === 'en' ? 'en-US' : 'fr-FR',
    { minimumFractionDigits: digits, maximumFractionDigits: digits },
).format(Number(value || 0));

export const formatQuantity = (value, unit, language = i18n.language, digits = 2) =>
    `${formatNumber(value, language, digits)} ${unit}`;

export const formatDate = (value, language = i18n.language, options) => {
    const dateOnly = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const date = value instanceof Date
        ? value
        : dateOnly
            ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12)
            : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'fr-FR', options || {
        day: '2-digit', month: language === 'en' ? 'short' : '2-digit', year: 'numeric',
    }).format(date);
};

export default i18n;
