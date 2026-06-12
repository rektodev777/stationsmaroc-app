import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getTransactionById, createTransaction, updateTransaction } from '../../services/transactionService';
import { getCustomers } from '../../services/customerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton'
import { TRANSACTION_NATURES } from '../../constants';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';

const TransactionFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { transactionId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        customer_id: null,
        amount:      '',
        nature:      'achat',
        date:        new Date().toISOString().split('T')[0],
        notes:       '',
    });
    const [customers, setCustomers]     = useState([]);
    const [errors,    setErrors]        = useState({});
    const [loading,   setLoading]       = useState(true);
    const [submitting,setSubmitting]    = useState(false);
    const [showCustomerPicker, setShowCustomerPicker] = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                const custData = await getCustomers().catch(() => []);
                setCustomers(custData || []);

                if (transactionId) {
                    const t = await getTransactionById(transactionId, navigation);
                    setForm({
                        customer_id: t.customer_id,
                        amount:      t.amount ? t.amount.toString() : '',
                        nature:      t.nature || 'achat',
                        date:        t.date,
                        notes:       t.notes || '',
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
        if (!form.customer_id)          e.customer_id = 'Client requis';
        if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Montant invalide';
        if (!form.date)                 e.date         = 'Date requise';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                ...form,
                amount: parseFloat(form.amount),
            };
            if (isEdit) await updateTransaction(transactionId, payload, navigation);
            else        await createTransaction(payload, navigation);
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
                title={isView ? "Détail transaction" : isEdit ? "Modifier transaction" : "Nouvelle transaction"}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    <FormSection title="INFORMATIONS" icon="information-outline">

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
                                                <Text style={[s.dropdownText, { color: form.customer_id === cust.id ? colors.primary : colors.text }]}>
                                                    {cust.name}
                                                </Text>
                                                {form.customer_id === cust.id && (
                                                    <Ionicons name="checkmark" size={scaleSize(16)} color={colors.primary} />
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        <FormLabel label="Montant *" error={errors.amount} />
                        {isView ? (
                            <ReadOnlyField icon="wallet-outline" value={`${form.amount} MAD`} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="wallet-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.amount}
                                    onChangeText={v => setField('amount', v)}
                                    placeholder="0.00"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="decimal-pad"
                                />
                                <Text style={[s.currency, { color: colors.textMuted }]}>MAD</Text>
                            </View>
                        )}

                        <FormLabel label="Date *" error={errors.date} />
                        {isView ? (
                            <ReadOnlyField icon="calendar-outline" value={form.date} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.date}
                                    onChangeText={v => setField('date', v)}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}
                    </FormSection>

                    <FormSection title="TRANSACTION" icon="swap-horizontal-bold">
                        <FormLabel label="Nature" />
                        {isView ? (
                            <ReadOnlyField icon="swap-horizontal-bold" value={TRANSACTION_NATURES.find(n => n.value === form.nature)?.label || form.nature} />
                        ) : (
                            <View style={s.chipRow}>
                                {TRANSACTION_NATURES.map(nat => {
                                    const isActive = form.nature === nat.value;
                                    return (
                                        <TouchableOpacity
                                            key={nat.value}
                                            style={[
                                                s.chip,
                                                { borderColor: colors.primary },
                                                isActive && { backgroundColor: colors.primary },
                                            ]}
                                            onPress={() => setField('nature', nat.value)}
                                        >
                                            <Text style={[
                                                s.chipText,
                                                { color: isActive ? '#fff' : colors.primary },
                                            ]}>
                                                {nat.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}

                        <FormLabel label="Notes" />
                        {isView ? (
                            <ReadOnlyField icon="document-text-outline" value={form.notes || 'Aucune note'} multiline />
                        ) : (
                            <View style={[s.inputRow, { alignItems: 'flex-start', paddingVertical: scaleSize(10) }]}>
                                <TextInput
                                    style={[s.input, { color: colors.text, height: scaleSize(80), textAlignVertical: 'top' }]}
                                    value={form.notes}
                                    onChangeText={v => setField('notes', v)}
                                    placeholder="Notes optionnelles..."
                                    placeholderTextColor={colors.textMuted}
                                    multiline
                                />
                            </View>
                        )}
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer la transaction'}</Text>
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
    container:     { flex: 1, backgroundColor: colors.background },
    loader:        { flex: 1, justifyContent: 'center', alignItems: 'center' },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    pickerBtnText:  { flex: 1, fontSize: scaleFont(14) },
    dropdown: {
        borderRadius: scaleSize(12), borderWidth: 1,
        marginBottom: scaleSize(14), overflow: 'hidden', maxHeight: scaleSize(200),
    },
    dropdownItem: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    dropdownText:   { fontSize: scaleFont(14) },
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    input:          { flex: 1, fontSize: scaleFont(14) },
    currency:       { fontSize: scaleFont(13), fontWeight: '600', marginLeft: scaleSize(8) },
    chipRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8), marginBottom: scaleSize(14) },
    chip: {
        borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(16),
        alignItems: 'center',
    },
    chipText:       { fontSize: scaleFont(12), fontWeight: '700' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText:     { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default TransactionFormScreen;
