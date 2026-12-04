import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';
import ReadOnlyField from './ReadOnlyField';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext';

const DatePickerField = ({ value, onChange, readOnly = false, icon = 'calendar-outline' }) => {
    const { colors } = useAppTheme();
    const { t } = useTranslation();
    const { language } = useLanguage();
    const [show, setShow] = useState(false);
    const [iosDate, setIosDate] = useState(value ? new Date(value + 'T00:00:00') : new Date());

    const date = value ? new Date(value + 'T00:00:00') : new Date();
    const displayDate = value
        ? new Date(value + 'T00:00:00').toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR')
        : t('Sélectionner une date');

    const handleChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShow(false);
        }
        if (selectedDate) {
            const y = selectedDate.getFullYear();
            const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
            const d = String(selectedDate.getDate()).padStart(2, '0');
            const dateStr = `${y}-${m}-${d}`;
            if (Platform.OS === 'ios') {
                setIosDate(selectedDate);
            }
            onChange(dateStr);
        }
    };

    const confirmIos = () => {
        setShow(false);
        const y = iosDate.getFullYear();
        const m = String(iosDate.getMonth() + 1).padStart(2, '0');
        const d = String(iosDate.getDate()).padStart(2, '0');
        onChange(`${y}-${m}-${d}`);
    };

    if (readOnly) {
        return <ReadOnlyField icon={icon} value={value || '-'} />;
    }

    const s = makeStyles(colors, scaleSize, scaleFont);

    return (
        <View style={s.wrapper}>
            <TouchableOpacity style={s.inputRow} onPress={() => setShow(true)} activeOpacity={0.7}>
                <Ionicons name={icon} size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                <Text style={[s.input, { color: value ? colors.text : colors.textMuted }]}>
                    {displayDate}
                </Text>
            </TouchableOpacity>
            {show && Platform.OS === 'android' && (
                <DateTimePicker value={date} mode="date" display="default" locale={language === 'en' ? 'en-US' : 'fr-FR'} onChange={handleChange} />
            )}
            {show && Platform.OS === 'ios' && (
                <View style={s.iosContainer}>
                    <View style={s.iosHeader}>
                        <TouchableOpacity onPress={() => setShow(false)}>
                            <Text style={[s.iosBtn, { color: colors.textMuted }]}>{t('Annuler')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={confirmIos}>
                            <Text style={[s.iosBtn, { color: colors.primary }]}>OK</Text>
                        </TouchableOpacity>
                    </View>
                    <DateTimePicker
                        value={iosDate}
                        mode="date"
                        display="spinner"
                        locale={language === 'en' ? 'en-US' : 'fr-FR'}
                        onChange={handleChange}
                    />
                </View>
            )}
        </View>
    );
};

const makeStyles = (colors, scaleSize, scaleFont) => ({
    wrapper: { marginBottom: scaleSize(12) },
    inputRow: {
        minHeight: scaleSize(48), flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
    },
    input: { flex: 1, fontSize: scaleFont(14) },
    iosContainer: {
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        overflow: 'hidden',
        marginTop: scaleSize(4),
    },
    iosHeader: {
        flexDirection: 'row', justifyContent: 'space-between',
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(10),
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    iosBtn: { fontSize: scaleFont(15), fontWeight: '600' },
});

export default DatePickerField;
