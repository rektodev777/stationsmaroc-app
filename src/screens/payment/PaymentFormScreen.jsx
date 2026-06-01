import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, ScrollView,
    TouchableOpacity, ActivityIndicator, TextInput,
    KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPaymentById, createPayment, updatePayment } from '../../services/paymentService';
import { getSuppliers } from '../../services/supplierService';
import { useAppTheme } from '../../theme/theme';
import { PAYMENT_MODES } from '../../constants';
import Header from '../../components/Header';

const PaymentFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { paymentId, mode = 'create', preselectedSupplierId } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        supplier_id:  preselectedSupplierId || null,
        amount:       '',
        date:         new Date().toISOString().split('T')[0],
        payment_mode: 'cash',
        notes:        '',
    });
    const [suppliers, setSuppliers]     = useState([]);
    const [errors,    setErrors]        = useState({});
    const [loading,   setLoading]       = useState(true);
    const [submitting,setSubmitting]    = useState(false);
    const [showSupplierPicker, setShowSupplierPicker] = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                const supData = await getSuppliers(navigation).catch(() => []);
                setSuppliers(supData || []);

                if (paymentId) {
                    const p = await getPaymentById(paymentId, navigation);
                    setForm({
                        supplier_id:  p.supplier_id,
                        amount:       p.amount ? p.amount.toString() : '',
                        date:         p.date,
                        payment_mode: p.payment_mode || 'cash',
                        notes:        p.notes || '',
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

    const validate = () => {
        const e = {};
        if (!form.supplier_id)       e.supplier_id  = 'Fournisseur requis';
        if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Montant invalide';
        if (!form.date)              e.date          = 'Date requise';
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

    const selectedSupplier = suppliers.find(s => s.id === form.supplier_id);

    if (loading) return (
        <SafeAreaView style={s.container}>
            <Header title="Chargement..." showBackButton />
            <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? "Détail paiement" : isEdit ? "Modifier paiement" : "Nouveau paiement"}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    <SectionCard title="INFORMATIONS" icon="information-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>

                        <FieldLabel label="Fournisseur *" error={errors.supplier_id} scaleFont={scaleFont} colors={colors} />
                        {isView ? (
                            <View style={s.readonlyField}>
                                <Text style={[s.readonlyText, { color: colors.text }]}>
                                    {selectedSupplier ? selectedSupplier.name : 'Non défini'}
                                </Text>
                            </View>
                        ) : (
                            <>
                                <TouchableOpacity
                                    style={[s.pickerBtn, errors.supplier_id && { borderColor: colors.danger }]}
                                    onPress={() => setShowSupplierPicker(!showSupplierPicker)}
                                >
                                    <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerBtnText, { color: selectedSupplier ? colors.text : colors.textMuted }]}>
                                        {selectedSupplier ? selectedSupplier.name : 'Sélectionner un fournisseur'}
                                    </Text>
                                    <Ionicons name={showSupplierPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showSupplierPicker && (
                                    <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        {suppliers.map(sup => (
                                            <TouchableOpacity
                                                key={sup.id}
                                                style={[s.dropdownItem, form.supplier_id === sup.id && { backgroundColor: colors.primary + '12' }]}
                                                onPress={() => { setField('supplier_id', sup.id); setShowSupplierPicker(false); }}
                                            >
                                                <Text style={[s.dropdownText, { color: form.supplier_id === sup.id ? colors.primary : colors.text }]}>
                                                    {sup.name}
                                                </Text>
                                                {form.supplier_id === sup.id && (
                                                    <Ionicons name="checkmark" size={scaleSize(16)} color={colors.primary} />
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        <FieldLabel label="Montant *" error={errors.amount} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="wallet-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.amount}
                                onChangeText={v => setField('amount', v)}
                                placeholder="0.00"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                editable={!isView}
                            />
                            <Text style={[s.currency, { color: colors.textMuted }]}>MAD</Text>
                        </View>

                        <FieldLabel label="Date *" error={errors.date} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.date}
                                onChangeText={v => setField('date', v)}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>
                    </SectionCard>

                    <SectionCard title="PAIEMENT" icon="card-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        <FieldLabel label="Mode de paiement" scaleFont={scaleFont} colors={colors} />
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
                                            isView && !isActive && { opacity: 0.4 },
                                        ]}
                                        onPress={() => !isView && setField('payment_mode', pm.value)}
                                        disabled={isView}
                                    >
                                        <Text style={[
                                            s.chipText,
                                            { color: isActive ? '#fff' : colors.primary },
                                        ]}>
                                            {pm.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <FieldLabel label="Notes" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, { alignItems: 'flex-start', paddingVertical: scaleSize(10) }, isView && { backgroundColor: colors.surface2 }]}>
                            <TextInput
                                style={[s.input, { color: colors.text, height: scaleSize(80), textAlignVertical: 'top' }]}
                                value={form.notes}
                                onChangeText={v => setField('notes', v)}
                                placeholder="Notes optionnelles..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                editable={!isView}
                            />
                        </View>
                    </SectionCard>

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

const SectionCard = ({ title, icon, children, colors, scaleSize, scaleFont }) => (
    <View style={{
        backgroundColor: colors.card, borderRadius: scaleSize(16),
        borderWidth: 1, borderColor: colors.border,
        marginBottom: scaleSize(14), overflow: 'hidden',
        elevation: 1, shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4,
    }}>
        <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
            borderBottomWidth: 1, borderBottomColor: colors.border,
            backgroundColor: colors.primary + '08',
            gap: scaleSize(8),
        }}>
            <MaterialCommunityIcons name={icon} size={scaleSize(16)} color={colors.primary} />
            <Text style={{ fontSize: scaleFont(11), fontWeight: '700', color: colors.primary, letterSpacing: 1 }}>
                {title}
            </Text>
        </View>
        <View style={{ padding: scaleSize(16) }}>{children}</View>
    </View>
);

const FieldLabel = ({ label, error, scaleFont, colors }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleSize(6) }}>
        <Text style={{ fontSize: scaleFont(12), fontWeight: '600', color: error ? colors.danger : colors.textSecondary }}>
            {label}
        </Text>
        {error ? <Text style={{ fontSize: scaleFont(11), color: colors.danger, marginLeft: 6 }}>{error}</Text> : null}
    </View>
);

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
    readonlyField: {
        backgroundColor: colors.surface2, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    readonlyText:   { fontSize: scaleFont(14) },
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

export default PaymentFormScreen;
