import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';
import { createCustomer, updateCustomer } from '../../services/customerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const CustomerFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { colors, isTablet } = useAppTheme();

    const { mode = 'create' } = route.params || {};
    const existing = route.params?.customer || null;
    const isEdit   = mode === 'edit' || (mode !== 'create' && !!existing);
    const isView   = mode === 'view';

    const [form, setForm] = useState({
        name:         existing?.name         || '',
        phone:        existing?.phone        || '',
        email:        existing?.email        || '',
        address:      existing?.address      || '',
        credit_limit: existing?.credit_limit?.toString() || '',
    });
    const [loading, setLoading] = useState(false);
    const [errors,  setErrors]  = useState({});

    const validate = () => {
        const e = {};
        if (!form.name.trim())                                  e.name         = 'Le nom est requis';
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email))  e.email        = 'Email invalide';
        if (form.credit_limit && isNaN(Number(form.credit_limit))) e.credit_limit = 'Montant invalide';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const payload = { ...form, credit_limit: form.credit_limit ? parseFloat(form.credit_limit) : null };
            if (isEdit) await updateCustomer(existing.id, payload, navigation);
            else        await createCustomer(payload, navigation);
            navigation.goBack();
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally     { setLoading(false); }
    };

    const s       = makeStyles(colors, scaleSize, scaleFont, isTablet);
    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    const FIELDS = [
        { label: 'Nom *',                  field: 'name',         placeholder: 'Nom du client',     icon: 'person-outline',   kb: 'default'      },
        { label: 'Téléphone',              field: 'phone',        placeholder: '+212 6XX XXX XXX',  icon: 'call-outline',     kb: 'phone-pad'    },
        { label: 'Email',                  field: 'email',        placeholder: 'client@email.ma',   icon: 'mail-outline',     kb: 'email-address'},
        { label: 'Adresse',                field: 'address',      placeholder: 'Adresse complète',  icon: 'location-outline', kb: 'default'      },
        { label: 'Limite de crédit (MAD)', field: 'credit_limit', placeholder: '0.00',              icon: 'card-outline',     kb: 'decimal-pad'  },
    ];

    return (
        <SafeAreaView style={s.container}>
            <Header title={isView ? 'Détail client' : isEdit ? 'Modifier client' : 'Nouveau client'} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="person-outline">
                        {FIELDS.map(({ label, field, placeholder, icon, kb }, idx) => (
                            <View key={field}>
                                <FormLabel label={label} error={errors[field]} />
                                {isView ? (
                                    <ReadOnlyField icon={icon} value={form[field]} color={errors[field] ? colors.danger : undefined} />
                                ) : (
                                    <>
                                        <View style={[s.inputRow, errors[field] && s.inputErr]}>
                                            <View style={s.inputIcon}>
                                                <Ionicons name={icon} size={scaleSize(17)} color={errors[field] ? colors.danger : colors.primary} />
                                            </View>
                                            <TextInput
                                                style={[s.input, { color: colors.text }]}
                                                placeholder={placeholder}
                                                placeholderTextColor={colors.textMuted}
                                                value={form[field]}
                                                onChangeText={v => setField(field, v)}
                                                keyboardType={kb}
                                                autoCapitalize={kb === 'email-address' ? 'none' : 'sentences'}
                                                autoCorrect={false}
                                                editable={!isView}
                                            />
                                        </View>
                                        {errors[field] ? (
                                            <View style={s.errRow}>
                                                <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                                <Text style={s.errTxt}>{errors[field]}</Text>
                                            </View>
                                        ) : null}
                                    </>
                                )}
                                {idx < FIELDS.length - 1 ? <View style={{ height: scaleSize(14) }} /> : null}
                            </View>
                        ))}
                    </FormSection>

                    {!isView && (
                        <TouchableOpacity
                            style={[s.btn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                            onPress={handleSubmit}
                            disabled={loading}
                            activeOpacity={0.85}
                        >
                            {loading ? <ActivityIndicator color="#fff" /> : (
                                <View style={s.btnRow}>
                                    <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                                    <Text style={s.btnTxt}>{isEdit ? 'Enregistrer' : 'Créer le client'}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg,
        borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden',
    },
    inputErr:  { borderColor: colors.danger },
    inputIcon: {
        width: scaleSize(46), height: scaleSize(50),
        justifyContent: 'center', alignItems: 'center',
        borderRightWidth: 1, borderRightColor: colors.border,
        backgroundColor: colors.primarySoft,
    },
    input:  { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
    errRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4) },
    errTxt: { fontSize: scaleFont(12), color: colors.danger, flex: 1 },
    btn: {
        borderRadius: scaleSize(14),
        paddingVertical: scaleSize(16),
        alignItems: 'center', justifyContent: 'center',
    },
    btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
    btnTxt: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
});

export default CustomerFormScreen;
