import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPaymentById, createPayment, updatePayment } from '../../services/paymentService';
import { apiClient } from '../../services/authService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton'
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';

const PAYMENT_MODES = [
    { label: 'Espèce',            value: 'espece',   icon: 'cash-outline' },
    { label: 'Chèque',            value: 'cheque',   icon: 'document-text-outline' },
    { label: 'Virement bancaire', value: 'virement', icon: 'swap-horizontal-outline' },
];

const PaymentFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { paymentId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        purchase_id:  null,
        amount:       '',
        payment_mode: 'espece',
        payment_date: new Date().toISOString().split('T')[0],
    });
    const [purchases, setPurchases]     = useState([]);
    const [errors,    setErrors]        = useState({});
    const [loading,   setLoading]       = useState(true);
    const [submitting,setSubmitting]    = useState(false);
    const [showPurchasePicker, setShowPurchasePicker] = useState(false);
    const [editPaymentData, setEditPaymentData] = useState(null);

    useEffect(() => {
        const init = async () => {
            try {
                const [res, paymentData] = await Promise.all([
                    apiClient.get('/paiements/pending'),
                    paymentId ? getPaymentById(paymentId, navigation) : Promise.resolve(null),
                ]);
                setPurchases(res.data?.data || []);

                if (paymentData) {
                    setEditPaymentData(paymentData);
                    setForm({
                        purchase_id:  paymentData.purchase_id,
                        amount:       paymentData.amount ? paymentData.amount.toString() : '',
                        payment_mode: paymentData.payment_mode || 'espece',
                        payment_date: paymentData.date || paymentData.payment_date,
                    });
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [paymentId]);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    const selectedPurchase = purchases.find(p => p.id === form.purchase_id) || editPaymentData?.purchase;

    const validate = () => {
        const e = {};
        if (!form.purchase_id)       e.purchase_id  = 'Achat requis';
        if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Montant invalide';
        if (!form.payment_date)      e.payment_date = 'Date requise';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                purchase_id: form.purchase_id,
                amount:      parseFloat(form.amount),
                payment_mode: form.payment_mode,
                payment_date: form.payment_date,
            };
            if (isEdit) await updatePayment(paymentId, payload, navigation);
            else        await createPayment(payload, navigation);
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (loading) return (
        <SafeAreaView style={s.container}>
            <Header title="Chargement..." showBackButton />
            <FormSkeleton />
        </SafeAreaView>
    );

    const title = isView ? "Détail paiement" : isEdit ? "Modifier paiement" : "Nouveau paiement";
    const supplierName = selectedPurchase?.supplier?.name || editPaymentData?.supplier?.name || '';

    return (
        <SafeAreaView style={s.container}>
            <Header title={title} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="information-outline">

                        <FormLabel label="Achat *" error={errors.purchase_id} />
                        {isView ? (
                            <ReadOnlyField icon="cart-outline" value={supplierName || 'Non défini'} />
                        ) : (
                            <>
                                <TouchableOpacity
                                    style={[s.pickerBtn, errors.purchase_id && { borderColor: colors.danger }]}
                                    onPress={() => setShowPurchasePicker(!showPurchasePicker)}
                                >
                                    <Ionicons name="cart-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerBtnText, { color: selectedPurchase ? colors.text : colors.textMuted }]}>
                                        {selectedPurchase
                                            ? `${supplierName} - ${selectedPurchase.total_price || ''} MAD`
                                            : 'Sélectionner un achat'}
                                    </Text>
                                    <Ionicons name={showPurchasePicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showPurchasePicker && (
                                    <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        {purchases.map(p => (
                                            <TouchableOpacity
                                                key={p.id}
                                                style={[s.dropdownItem, form.purchase_id === p.id && { backgroundColor: colors.primary + '12' }]}
                                                onPress={() => { setField('purchase_id', p.id); setShowPurchasePicker(false); }}
                                            >
                                                <Text style={[s.dropdownText, { color: form.purchase_id === p.id ? colors.primary : colors.text, flex: 1 }]}>
                                                    {p.supplier?.name || 'Inconnu'}
                                                </Text>
                                                <Text style={[s.dropdownText, { color: colors.textMuted }]}>
                                                    {p.total_price} MAD
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {selectedPurchase && (
                            <View style={s.infoBox}>
                                <Text style={s.infoBoxTitle}>Détails achat</Text>
                                <View style={s.infoBoxRow}>
                                    <Text style={s.infoBoxLabel}>Total TTC</Text>
                                    <Text style={s.infoBoxValue}>{selectedPurchase.total_price} MAD</Text>
                                </View>
                                <View style={s.infoBoxRow}>
                                    <Text style={s.infoBoxLabel}>Reste à payer</Text>
                                    <Text style={s.infoBoxValue}>
                                        {selectedPurchase.remaining_amount ?? (selectedPurchase.total_price - (selectedPurchase.paid_amount || 0))} MAD
                                    </Text>
                                </View>
                                {isView && (
                                    <>
                                        {selectedPurchase.supplier?.name && (
                                            <View style={s.infoBoxRow}>
                                                <Text style={s.infoBoxLabel}>Fournisseur</Text>
                                                <Text style={s.infoBoxValue}>{selectedPurchase.supplier.name}</Text>
                                            </View>
                                        )}
                                        {selectedPurchase.reference && (
                                            <View style={s.infoBoxRow}>
                                                <Text style={s.infoBoxLabel}>Référence</Text>
                                                <Text style={s.infoBoxValue}>{selectedPurchase.reference}</Text>
                                            </View>
                                        )}
                                        {selectedPurchase.status && (
                                            <View style={s.infoBoxRow}>
                                                <Text style={s.infoBoxLabel}>Statut</Text>
                                                <Text style={s.infoBoxValue}>{selectedPurchase.status}</Text>
                                            </View>
                                        )}
                                    </>
                                )}
                            </View>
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
                                    placeholder={selectedPurchase ? `Reste: ${selectedPurchase.remaining_amount ?? (selectedPurchase.total_price - (selectedPurchase.paid_amount || 0))} MAD` : "0.00"}
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="decimal-pad"
                                />
                                <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                            </View>
                        )}

                        <FormLabel label="Date de paiement *" error={errors.payment_date} />
                        {isView ? (
                            <ReadOnlyField icon="calendar-outline" value={form.payment_date} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.payment_date}
                                    onChangeText={v => setField('payment_date', v)}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}
                    </FormSection>

                    <FormSection title="PAIEMENT" icon="card-outline">
                        <FormLabel label="Mode de paiement" />
                        {isView ? (
                            <ReadOnlyField icon="card-outline" value={PAYMENT_MODES.find(pm => pm.value === form.payment_mode)?.label || form.payment_mode} />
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
                                            onPress={() => !isView && setField('payment_mode', pm.value)}
                                            disabled={isView}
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer le paiement'}</Text>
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
    currencyLabel:  { fontSize: scaleFont(13), fontWeight: '600', marginLeft: scaleSize(8) },
    chipRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8), marginBottom: scaleSize(14) },
    chip: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(16),
    },
    chipText:       { fontSize: scaleFont(12), fontWeight: '700' },
    infoBox: {
        backgroundColor: colors.primary + '0D', borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.primary + '30',
        padding: scaleSize(14), marginBottom: scaleSize(14),
    },
    infoBoxTitle:  { fontSize: scaleFont(13), fontWeight: '700', color: colors.primary, marginBottom: scaleSize(8) },
    infoBoxRow:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: scaleSize(4) },
    infoBoxLabel:  { fontSize: scaleFont(13), color: colors.textMuted },
    infoBoxValue:  { fontSize: scaleFont(13), fontWeight: '600', color: colors.text },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText:     { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default PaymentFormScreen;
