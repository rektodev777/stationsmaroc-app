import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { useAuth } from './AuthContext';
import i18n, { normalizeLanguage, formatCurrency, formatDate } from '../i18n';

const LanguageContext = createContext(null);
const preferenceKey = userId => `stationmaroc-language:${userId}`;

export const LanguageProvider = ({ children }) => {
    const { user, loading: authLoading } = useAuth();
    const [language, setLanguageState] = useState(i18n.language || 'fr');
    const [isReady, setIsReady] = useState(false);
    const requestId = useRef(0);

    useEffect(() => {
        if (authLoading) return;
        const id = ++requestId.current;
        const resolveLanguage = async () => {
            const profileLanguage = normalizeLanguage(user?.language || user?.preferred_language || user?.locale);
            const storedLanguage = user?.id
                ? normalizeLanguage(await AsyncStorage.getItem(preferenceKey(user.id)))
                : null;
            const deviceLanguage = normalizeLanguage(getLocales()?.[0]?.languageCode);
            const resolved = profileLanguage || storedLanguage || deviceLanguage || 'fr';
            await i18n.changeLanguage(resolved);
            if (requestId.current === id) {
                setLanguageState(resolved);
                setIsReady(true);
            }
        };
        resolveLanguage().catch(() => {
            if (requestId.current === id) {
                setLanguageState('fr');
                i18n.changeLanguage('fr').finally(() => setIsReady(true));
            }
        });
    }, [authLoading, user?.id, user?.language, user?.preferred_language, user?.locale]);

    const setLanguage = useCallback(async nextLanguage => {
        const normalized = normalizeLanguage(nextLanguage);
        if (!normalized) return;
        setLanguageState(normalized);
        await i18n.changeLanguage(normalized);
        if (user?.id) await AsyncStorage.setItem(preferenceKey(user.id), normalized);
    }, [user?.id]);

    const value = useMemo(() => ({
        language, isReady, setLanguage,
        formatCurrency: amount => formatCurrency(amount, language),
        formatDate: (date, options) => formatDate(date, language, options),
    }), [language, isReady, setLanguage]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
    return context;
};
