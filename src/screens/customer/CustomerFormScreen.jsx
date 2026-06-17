import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, Switch, KeyboardAvoidingView, Platform } from 'react-native';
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
    const route = useRoute();
    const { colors, isTablet } = useAppTheme();

    const { mode = 'create' } = route.params || {};
    const existing = route.params?.customer || null;
    const isEdit = mode === 'edit' || (mode !== 'create' && !!existing);
    const isView = mode === 'view';

    const [form, setForm] = useState({
        name: existing?.name || '',
        email: existing?.email || '',
        phone: existing?.phone || '',
        company: existing?.company || '',
        ice: existing?.ice || '',
        rc: existing?.rc || '',
        if: existing?.if || '',
        address: existing?.address || '',
        city: existing?.city || '',
        country: existing?.country || 'Maroc',
        subscription: existing?.subscription || 'Basic',
        // Champs pour le débit initial (création uniquement)
        debit: false,
        amount: '',
        payment_mode: 'espece',
    });

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [showDebitFields, setShowDebitFields] = useState(false);

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom est requis';
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email invalide';
        if (form.amount && isNaN(Number(form.amount))) e.amount = 'Montant invalide';
        if (form.amount && parseFloat(form.amount) <= 0) e.amount = 'Le montant doit être supérieur à 0';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const payload = {
                name: form.name.trim(),
                email: form.email || null,
                phone: form.phone || null,
                company: form.company || null,
                ice: form.ice || null,
                rc: form.rc || null,
                if: form.if || null,
                address: form.address || null,
                city: form.city || null,
                country: form.country || 'Maroc',
                subscription: form.subscription,
            };

            // Ajouter le débit initial uniquement en création
            if (!isEdit && form.debit && form.amount) {
                payload.debit = true;
                payload.amount = parseFloat(form.amount);
                payload.payment_mode = form.payment_mode;
            }

            if (isEdit) {
                await updateCustomer(existing.id, payload, navigation);
            } else {
                await createCustomer(payload, navigation);
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
        }
    };

    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    // Champs du formulaire avec leurs propriétés
    const FIELDS = [
        { label: 'Nom *', field: 'name', placeholder: 'Nom du client', icon: 'person-outline', kb: 'default' },
        { label: 'Email', field: 'email', placeholder: 'client@email.ma', icon: 'mail-outline', kb: 'email-address' },
        { label: 'Téléphone', field: 'phone', placeholder: '+212 6XX XXX XXX', icon: 'call-outline', kb: 'phone-pad' },
        { label: 'Société', field: 'company', placeholder: 'Nom de la société', icon: 'business-outline', kb: 'default' },
        { label: 'ICE', field: 'ice', placeholder: 'Identifiant Commun de l\'Entreprise', icon: 'document-text-outline', kb: 'default' },
        { label: 'RC', field: 'rc', placeholder: 'Registre de Commerce', icon: 'document-text-outline', kb: 'default' },
        { label: 'IF', field: 'if', placeholder: 'Identifiant Fiscal', icon: 'document-text-outline', kb: 'default' },
        { label: 'Adresse', field: 'address', placeholder: 'Adresse complète', icon: 'location-outline', kb: 'default' },
        { label: 'Ville', field: 'city', placeholder: 'Ville', icon: 'location-outline', kb: 'default' },
        { label: 'Pays', field: 'country', placeholder: 'Pays', icon: 'globe-outline', kb: 'default' },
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
                        {FIELDS.map(({ label, field, placeholder, icon, kb }) => (
                            <View key={field}>
                                <FormLabel label={label} error={errors[field]} />
                                {isView ? (
                                    <ReadOnlyField icon={icon} value={form[field]} />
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
                            </View>
                        ))}

                        {/* Abonnement */}
                        <FormLabel label="Abonnement" />
                        {isView ? (
                            <ReadOnlyField icon="ribbon-outline" value={form.subscription} />
                        ) : (
                            <View style={s.pickerContainer}>
                                <TouchableOpacity
                                    style={[s.pickerBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                                    onPress={() => {
                                        const options = ['Basic', 'Premium', 'VIP'];
                                        Alert.alert(
                                            'Abonnement',
                                            'Sélectionnez le type d\'abonnement',
                                            options.map(opt => ({
                                                text: opt,
                                                onPress: () => setField('subscription', opt),
                                                style: form.subscription === opt ? 'default' : 'default'
                                            })),
                                            { cancelable: true }
                                        );
                                    }}
                                >
                                    <Ionicons name="ribbon-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerText, { color: form.subscription ? colors.text : colors.textMuted }]}>
                                        {form.subscription || 'Sélectionner'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                            </View>
                        )}
                    </FormSection>

                    {/* Débit initial - uniquement en création */}
                    {!isEdit && !isView && (
                        <FormSection title="DÉBIT INITIAL" icon="cash-outline">
                            <View style={s.switchRow}>
                                <Text style={{ fontSize: scaleFont(14), color: colors.text }}>Ajouter un débit (Solde -)</Text>
                                <Switch
                                    value={form.debit}
                                    onValueChange={v => {
                                        setField('debit', v);
                                        setShowDebitFields(v);
                                        if (!v) {
                                            setField('amount', '');
                                            setField('payment_mode', 'espece');
                                        }
                                    }}
                                    trackColor={{ false: colors.border, true: colors.primary + '60' }}
                                    thumbColor={form.debit ? colors.primary : colors.textMuted}
                                />
                            </View>

                            {showDebitFields && (
                                <>
                                    <View style={{ height: scaleSize(10) }} />
                                    <FormLabel label="Montant *" error={errors.amount} />
                                    <View style={[s.inputRow, errors.amount && s.inputErr]}>
                                        <View style={s.inputIcon}>
                                            <Ionicons name="cash-outline" size={scaleSize(17)} color={errors.amount ? colors.danger : colors.primary} />
                                        </View>
                                        <TextInput
                                            style={[s.input, { color: colors.text }]}
                                            placeholder="0.00"
                                            placeholderTextColor={colors.textMuted}
                                            value={form.amount}
                                            onChangeText={v => setField('amount', v)}
                                            keyboardType="decimal-pad"
                                        />
                                        <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                                    </View>

                                    <FormLabel label="Mode de paiement" />
                                    <View style={s.pickerContainer}>
                                        <TouchableOpacity
                                            style={[s.pickerBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                                            onPress={() => {
                                                const options = ['espece', 'cheque', 'virement'];
                                                const labels = ['Espèce', 'Chèque', 'Virement'];
                                                Alert.alert(
                                                    'Mode de paiement',
                                                    'Sélectionnez le mode de paiement',
                                                    options.map((opt, idx) => ({
                                                        text: labels[idx],
                                                        onPress: () => setField('payment_mode', opt),
                                                        style: form.payment_mode === opt ? 'default' : 'default'
                                                    })),
                                                    { cancelable: true }
                                                );
                                            }}
                                        >
                                            <Ionicons name="card-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                            <Text style={[s.pickerText, { color: form.payment_mode ? colors.text : colors.textMuted }]}>
                                                {form.payment_mode === 'espece' ? 'Espèce' :
                                                    form.payment_mode === 'cheque' ? 'Chèque' :
                                                        form.payment_mode === 'virement' ? 'Virement' : 'Sélectionner'}
                                            </Text>
                                            <Ionicons name="chevron-down" size={scaleSize(16)} color={colors.textMuted} />
                                        </TouchableOpacity>
                                    </View>
                                </>
                            )}
                        </FormSection>
                    )}

                    {!isView && (
                        <TouchableOpacity
                            style={[s.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                            onPress={handleSubmit}
                            disabled={loading}
                            activeOpacity={0.85}
                        >
                            {loading ? <ActivityIndicator color="#fff" /> : (
                                <View style={s.btnRow}>
                                    <Ionicons name={isEdit ? 'save-outline' : 'checkmark-circle-outline'} size={scaleSize(20)} color="#fff" />
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer' : 'Créer le client'}</Text>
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
        overflow: 'hidden', marginBottom: scaleSize(14),
    },
    inputErr: { borderColor: colors.danger },
    inputIcon: {
        width: scaleSize(46), height: scaleSize(50),
        justifyContent: 'center', alignItems: 'center',
        borderRightWidth: 1, borderRightColor: colors.border,
        backgroundColor: colors.primarySoft,
    },
    input: { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
    errRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4), marginBottom: scaleSize(8) },
    errTxt: { fontSize: scaleFont(12), color: colors.danger, flex: 1 },
    currencyLabel: { fontSize: scaleFont(13), fontWeight: '600', marginRight: scaleSize(12) },
    pickerContainer: { marginBottom: scaleSize(14) },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: scaleSize(12), borderWidth: 1,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
    },
    pickerText: { flex: 1, fontSize: scaleFont(14) },
    switchRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
        marginBottom: scaleSize(14),
    },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(5), borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(5) },
    statusDot: { width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },
    statusTxt: { fontSize: scaleFont(13), fontWeight: '600' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', justifyContent: 'center',
        marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default CustomerFormScreen;