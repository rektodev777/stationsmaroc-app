import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getTransactionById, createTransaction, updateTransaction } from '../../services/transactionService';
import { getCustomers } from '../../services/customerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';
import DatePickerField from '../../components/DatePickerField';
import { useAuth } from '../../context/AuthContext';

const PAYMENT_MODES = [
    { label: 'Espèce', value: 'espece', icon: 'cash-outline' },
    { label: 'Chèque', value: 'cheque', icon: 'document-text-outline' },
    { label: 'Virement', value: 'virement', icon: 'swap-horizontal-outline' },
];

// Fonction pour extraire uniquement la date YYYY-MM-DD
const extractDate = (dateStr) => {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    try {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
        }
    } catch (e) { }
    return dateStr;
};

const TransactionFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { transactionId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [form, setForm] = useState({
        customer_id: null,
        amount: '',
        payment_mode: 'espece',
        date: new Date().toISOString().split('T')[0],
    });
    const [customers, setCustomers] = useState([]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [showCustomerPicker, setShowCustomerPicker] = useState(false);
    const [showPaymentPicker, setShowPaymentPicker] = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                const custData = await getCustomers().catch(() => []);
                setCustomers(custData || []);

                if (transactionId) {
                    const t = await getTransactionById(transactionId, navigation);
                    setForm({
                        customer_id: t.customer_id,
                        amount: t.amount ? t.amount.toString() : '',
                        payment_mode: t.payment_mode || 'espece',
                        // Extraire uniquement la date YYYY-MM-DD
                        date: extractDate(t.date) || new Date().toISOString().split('T')[0],
                    });
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [transactionId]);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    const validate = () => {
        const e = {};
        if (!form.customer_id) e.customer_id = 'Client requis';
        if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Montant invalide';
        if (!form.date) e.date = 'Date requise';
        if (!form.payment_mode) e.payment_mode = 'Mode de paiement requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                customer_id: form.customer_id,
                amount: parseFloat(form.amount),
                payment_mode: form.payment_mode,
                date: form.date,
            };

            if (isEdit) {
                await updateTransaction(transactionId, payload, navigation);
            } else {
                await createTransaction(payload, navigation);
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);
    const selectedCustomer = customers.find(c => c.id === form.customer_id);

    if (loading) return (
        <SafeAreaView style={s.container}>
            <Header title="Chargement..." showBackButton />
            <FormSkeleton />
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? "Détail crédit" : isEdit ? "Modifier crédit" : "Nouveau crédit"}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="information-outline">

                        {/* Client */}
                        <FormLabel label="Client *" error={errors.customer_id} />
                        {isView ? (
                            <ReadOnlyField icon="people-outline" value={selectedCustomer ? selectedCustomer.name : 'Non défini'} />
                        ) : (
                            <>
                                <TouchableOpacity
                                    style={[s.pickerBtn, errors.customer_id && { borderColor: colors.danger }]}
                                    onPress={() => setShowCustomerPicker(!showCustomerPicker)}
                                >
                                    <Ionicons name="people-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerBtnText, { color: selectedCustomer ? colors.text : colors.textMuted }]}>
                                        {selectedCustomer ? selectedCustomer.name : 'Sélectionner un client'}
                                    </Text>
                                    <Ionicons name={showCustomerPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showCustomerPicker && (
                                    <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        {customers.map(cust => (
                                            <TouchableOpacity
                                                key={cust.id}
                                                style={[s.dropdownItem, form.customer_id === cust.id && { backgroundColor: colors.primary + '12' }]}
                                                onPress={() => { setField('customer_id', cust.id); setShowCustomerPicker(false); }}
                                            >
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) }}>
                                                    <View style={[s.radioOuter, form.customer_id === cust.id && { borderColor: colors.primary }]}>
                                                        {form.customer_id === cust.id && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                    </View>
                                                    <Text style={[s.dropdownText, { color: form.customer_id === cust.id ? colors.primary : colors.text }]}>
                                                        {cust.name}
                                                    </Text>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {/* Montant */}
                        <FormLabel label="Montant *" error={errors.amount} />
                        {isView ? (
                            <ReadOnlyField icon="wallet-outline" value={`${parseFloat(form.amount || 0).toFixed(2)} MAD`} />
                        ) : (
                            <View style={[s.inputRow, errors.amount && s.inputErr]}>
                                <View style={s.inputIcon}>
                                    <Ionicons name="wallet-outline" size={scaleSize(17)} color={errors.amount ? colors.danger : colors.primary} />
                                </View>
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.amount}
                                    onChangeText={v => setField('amount', v)}
                                    placeholder="0.00"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="decimal-pad"
                                />
                                <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                            </View>
                        )}
                        {errors.amount ? (
                            <View style={s.errRow}>
                                <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                <Text style={s.errTxt}>{errors.amount}</Text>
                            </View>
                        ) : null}

                        {/* Mode de paiement */}
                        <FormLabel label="Mode de paiement *" error={errors.payment_mode} />
                        {isView ? (
                            <ReadOnlyField icon="card-outline" value={
                                PAYMENT_MODES.find(p => p.value === form.payment_mode)?.label || form.payment_mode
                            } />
                        ) : (
                            <View style={s.chipRow}>
                                {PAYMENT_MODES.map(pm => {
                                    const isActive = form.payment_mode === pm.value;
                                    return (
                                        <TouchableOpacity
                                            key={pm.value}
                                            style={[
                                                s.chip,
                                                { borderColor: colors.primary },
                                                isActive && { backgroundColor: colors.primary },
                                            ]}
                                            onPress={() => setField('payment_mode', pm.value)}
                                        >
                                            <Ionicons name={pm.icon} size={scaleSize(14)} color={isActive ? '#fff' : colors.primary} style={{ marginRight: scaleSize(4) }} />
                                            <Text style={[s.chipText, { color: isActive ? '#fff' : colors.primary }]}>
                                                {pm.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}

                        {/* Date - avec extraction du format */}
                        <FormLabel label="Date *" error={errors.date} />
                        <DatePickerField
                            value={form.date}
                            onChange={v => setField('date', v)}
                            readOnly={isView}
                        />
                    </FormSection>

                    {!isView && (
                        <TouchableOpacity
                            style={[s.submitBtn, { backgroundColor: colors.primary }, submitting && { opacity: 0.75 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                    <Ionicons name={isEdit ? 'save-outline' : 'checkmark-circle-outline'} size={scaleSize(20)} color="#fff" />
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer' : 'Créer le crédit'}</Text>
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
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    pickerBtnText: { flex: 1, fontSize: scaleFont(14) },
    dropdown: {
        borderRadius: scaleSize(12), borderWidth: 1,
        marginBottom: scaleSize(14), overflow: 'hidden', maxHeight: scaleSize(200),
    },
    dropdownItem: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    dropdownText: { fontSize: scaleFont(14) },
    radioOuter: {
        width: scaleSize(20), height: scaleSize(20), borderRadius: scaleSize(10),
        borderWidth: 2, borderColor: colors.border,
        justifyContent: 'center', alignItems: 'center',
    },
    radioInner: { width: scaleSize(10), height: scaleSize(10), borderRadius: scaleSize(5) },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8), marginBottom: scaleSize(14) },
    chip: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(16),
    },
    chipText: { fontSize: scaleFont(12), fontWeight: '700' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default TransactionFormScreen;