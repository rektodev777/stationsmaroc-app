import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert, Switch } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPurchaseById, createPurchase, updatePurchase } from '../../services/purchaseService';
import { getProducts } from '../../services/productService';
import { getSuppliers } from '../../services/supplierService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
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

const PurchaseFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { purchaseId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [form, setForm] = useState({
        supplier_id:    null,
        product_id:     null,
        quantity:       '1',
        price_per_unit: '',
        tva:            '0',
        purchase_date:  new Date().toISOString().split('T')[0],
        payment_mode:   'espece',
        amount:         '',
        payment_date:   new Date().toISOString().split('T')[0],
        is_credit:      false,
    });
    const [suppliers, setSuppliers]     = useState([]);
    const [products,  setProducts]      = useState([]);
    const [errors,    setErrors]        = useState({});
    const [loading,   setLoading]       = useState(true);
    const [submitting,setSubmitting]    = useState(false);
    const [showSupplierPicker, setShowSupplierPicker] = useState(false);
    const [tvaPickerOpen, setTvaPickerOpen] = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                const [supData, prodData] = await Promise.all([
                    getSuppliers(navigation).catch(() => []),
                    getProducts(navigation).catch(() => []),
                ]);
                setSuppliers(supData || []);
                setProducts(prodData || []);

                if (purchaseId) {
                    const p = await getPurchaseById(purchaseId, navigation);
                    const payment = p.payments && p.payments[0];
                    setForm({
                        supplier_id:    p.supplier_id,
                        product_id:     p.product_id,
                        quantity:       (p.quantity || 1).toString(),
                        price_per_unit: (p.price_per_unit || '').toString(),
                        tva:            (p.tva || 0).toString(),
                        purchase_date:  p.purchase_date,
                        payment_mode:   payment?.payment_mode || 'espece',
                        amount:         (payment?.amount || p.total_price || 0).toString(),
                        payment_date:   payment?.date || p.purchase_date,
                        is_credit:      p.is_credit ?? false,
                    });
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [purchaseId]);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    const totalAmount = useMemo(() => {
        const qty = parseFloat(form.quantity) || 0;
        const prc = parseFloat(form.price_per_unit) || 0;
        const tva = parseFloat(form.tva) || 0;
        const subtotal = qty * prc;
        return (subtotal + subtotal * tva / 100).toFixed(2);
    }, [form.quantity, form.price_per_unit, form.tva]);

    const validate = () => {
        const e = {};
        if (!form.supplier_id)    e.supplier_id    = 'Fournisseur requis';
        if (!form.product_id)     e.product_id     = 'Produit requis';
        if (!form.quantity || parseFloat(form.quantity) <= 0) e.quantity = 'Qté invalide';
        if (form.price_per_unit === '' || parseFloat(form.price_per_unit) < 0) e.price_per_unit = 'Prix invalide';
        if (!form.purchase_date)  e.purchase_date  = 'Date requise';
        if (!isEdit) {
            if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Montant requis';
            if (!form.payment_date)   e.payment_date   = 'Date de paiement requise';
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const base = {
                supplier_id:    form.supplier_id,
                product_id:     form.product_id,
                quantity:       parseInt(form.quantity) || 1,
                price_per_unit: parseFloat(form.price_per_unit) || 0,
                tva:            parseFloat(form.tva) || 0,
                purchase_date:  form.purchase_date,
                is_credit:      form.is_credit,
                total_price:    parseFloat(totalAmount),
            };
            const payload = isEdit ? base : {
                ...base,
                payment_mode:   form.payment_mode,
                amount:         parseFloat(form.amount) || 0,
                payment_date:   form.payment_date,
            };
            if (isEdit) await updatePurchase(purchaseId, payload, navigation);
            else        await createPurchase(payload, navigation);
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const selectedSupplier = suppliers.find(s => s.id === form.supplier_id);
    const selectedProduct  = products.find(p => p.id === form.product_id);

    if (loading) return (
        <SafeAreaView style={s.container}>
            <Header title="Chargement..." showBackButton />
            <FormSkeleton />
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? "Détail achat" : isEdit ? "Modifier achat" : "Nouvel achat"}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    {/* ── Fournisseur ── */}
                    <FormSection title="INFORMATIONS" icon="information-outline">

                        <FormLabel label="Fournisseur *" error={errors.supplier_id} />
                        {isView ? (
                            <ReadOnlyField icon="business-outline" value={selectedSupplier ? selectedSupplier.name : 'Non défini'} />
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
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), flex: 1 }}>
                                                    <View style={[s.radioOuter, form.supplier_id === sup.id && { borderColor: colors.primary }]}>
                                                        {form.supplier_id === sup.id && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={[s.dropdownText, { color: form.supplier_id === sup.id ? colors.primary : colors.text }]}>
                                                            {sup.name}
                                                        </Text>
                                                        {hasPermission('all') && sup.partner && (
                                                            <Text style={[s.dropdownSub, { color: colors.textMuted }]}>
                                                                {sup.partner.name}
                                                            </Text>
                                                        )}
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {hasPermission('all') && selectedSupplier?.partner && (
                            <View style={{ marginBottom: scaleSize(14) }}>
                                <FormLabel label="Partenaire" />
                                <ReadOnlyField icon="business-outline" value={selectedSupplier.partner.name || '—'} />
                            </View>
                        )}

                        {!isView && (
                            <View style={[s.creditToggle, { marginBottom: scaleSize(14) }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), flex: 1 }}>
                                    <Ionicons name="card-outline" size={scaleSize(18)} color={colors.primary} />
                                    <View>
                                        <Text style={[s.creditLabel, { color: colors.text }]}>Achat à crédit</Text>
                                        <Text style={[s.creditSub, { color: colors.textMuted }]}>Reportez le paiement à plus tard</Text>
                                    </View>
                                </View>
                                <Switch
                                    value={form.is_credit}
                                    onValueChange={v => setField('is_credit', v)}
                                    trackColor={{ false: colors.border, true: colors.primary + '60' }}
                                    thumbColor={form.is_credit ? colors.primary : colors.textMuted}
                                />
                            </View>
                        )}

                        {isView && (
                            <View style={{ marginBottom: scaleSize(14) }}>
                                <FormLabel label="Achat à crédit" />
                                <ReadOnlyField icon="card-outline" value={form.is_credit ? 'Oui' : 'Non'} />
                            </View>
                        )}

                        <FormLabel label="Date d'achat *" error={errors.purchase_date} />
                        {isView ? (
                            <ReadOnlyField icon="calendar-outline" value={form.purchase_date} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.purchase_date}
                                    onChangeText={v => setField('purchase_date', v)}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}
                    </FormSection>

                    {/* ── Produit ── */}
                    <FormSection title="PRODUIT" icon="cube-outline">
                        <FormLabel label="Produit *" error={errors.product_id} />
                        {isView ? (
                            <ReadOnlyField icon="cube-outline" value={selectedProduct ? selectedProduct.name : 'Inconnu'} />
                        ) : (
                            <View style={s.productScroll}>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: scaleSize(8) }}>
                                    {products.map(p => (
                                        <TouchableOpacity
                                            key={p.id}
                                            style={[s.productChip, form.product_id === p.id && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                            onPress={() => setField('product_id', p.id)}
                                        >
                                            <Text style={[s.productChipText, form.product_id === p.id && { color: '#fff' }]} numberOfLines={1}>
                                                {p.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        <View style={s.itemRow}>
                            <View style={{ flex: 1 }}>
                                <FormLabel label="Quantité *" error={errors.quantity} />
                                {isView ? (
                                    <ReadOnlyField value={form.quantity} />
                                ) : (
                                    <View style={[s.inputRow, { marginBottom: 0 }]}>
                                        <TextInput
                                            style={[s.input, { color: colors.text }]}
                                            value={form.quantity}
                                            onChangeText={v => setField('quantity', v)}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                )}
                            </View>
                            <View style={{ flex: 2, marginHorizontal: scaleSize(8) }}>
                                <FormLabel label="Prix unit. *" error={errors.price_per_unit} />
                                {isView ? (
                                    <ReadOnlyField value={`${form.price_per_unit} MAD`} />
                                ) : (
                                    <View style={[s.inputRow, { marginBottom: 0 }]}>
                                        <TextInput
                                            style={[s.input, { color: colors.text }]}
                                            value={form.price_per_unit}
                                            onChangeText={v => setField('price_per_unit', v)}
                                            keyboardType="decimal-pad"
                                        />
                                    </View>
                                )}
                            </View>
                        </View>

                        <View style={{ marginTop: scaleSize(14) }}>
                            <FormLabel label="TVA %" />
                            {isView ? (
                                <ReadOnlyField value={`${form.tva}%`} />
                            ) : (
                                <View style={[s.pickerBtn, { marginBottom: 0 }]}>
                                    <MaterialCommunityIcons name="percent" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TouchableOpacity
                                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                                        onPress={() => setTvaPickerOpen(!tvaPickerOpen)}
                                    >
                                        <Text style={[s.pickerBtnText, { color: colors.text }]}>
                                            {form.tva}%
                                        </Text>
                                        <Ionicons name={tvaPickerOpen ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                    </TouchableOpacity>
                                </View>
                            )}
                            {tvaPickerOpen && (
                                <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                    {['0', '10', '20'].map(v => (
                                        <TouchableOpacity
                                            key={v}
                                            style={[s.dropdownItem, form.tva === v && { backgroundColor: colors.primary + '12' }]}
                                            onPress={() => { setField('tva', v); setTvaPickerOpen(false); }}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) }}>
                                                <View style={[s.radioOuter, form.tva === v && { borderColor: colors.primary }]}>
                                                    {form.tva === v && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                </View>
                                                <Text style={[s.dropdownText, { color: form.tva === v ? colors.primary : colors.text }]}>{v}%</Text>
                                            </View>
                                            <Text style={[s.tvaDesc, { color: colors.textMuted }]}>
                                                {v === '0' ? '' : v === '10' ? 'Taux réduit' : 'Taux normal'}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>

                        {/* <View style={[s.totalRow, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '30', marginTop: scaleSize(12) }]}>
                            <Text style={[s.totalLabel, { color: colors.textSecondary }]}>Total TTC</Text>
                            <Text style={[s.totalValue, { color: colors.primary }]}>{totalAmount} MAD</Text>
                        </View> */}

                        <View style={{ height: scaleSize(12) }} />
                        <FormLabel label="Total TTC (calculé)" />
                        <View style={[s.inputRow, { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calculator-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={`${totalAmount}`}
                                editable={false}
                            />
                            <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                        </View>
                    </FormSection>

                    {/* ── Paiement ── */}
                    {!isEdit && (
                        <FormSection title="PAIEMENT" icon="card-outline">
                            <FormLabel label="Montant payé *" error={errors.amount} />
                            {isView ? (
                                <ReadOnlyField icon="wallet-outline" value={`${form.amount} MAD`} />
                            ) : (
                                <View style={[s.inputRow]}>
                                    <Ionicons name="wallet-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        value={form.amount}
                                        onChangeText={v => setField('amount', v)}
                                        placeholder={totalAmount}
                                        placeholderTextColor={colors.textMuted}
                                        keyboardType="decimal-pad"
                                    />
                                    <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                                </View>
                            )}

                            <FormLabel label="Mode de paiement *" />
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
                    )}

                    {/* ── Submit ── */}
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer l\'achat'}</Text>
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
    dropdownSub:    { fontSize: scaleFont(11), marginTop: scaleSize(2) },
    radioOuter: {
        width: scaleSize(20), height: scaleSize(20), borderRadius: scaleSize(10),
        borderWidth: 2, borderColor: colors.border,
        justifyContent: 'center', alignItems: 'center',
    },
    radioInner:  { width: scaleSize(10), height: scaleSize(10), borderRadius: scaleSize(5) },
    tvaDesc:     { fontSize: scaleFont(11), fontWeight: '500' },
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    input:          { flex: 1, fontSize: scaleFont(14) },
    currencyLabel:  { fontSize: scaleFont(13), fontWeight: '600', marginLeft: scaleSize(8) },
    productScroll:  { marginBottom: scaleSize(10) },
    productChip: {
        borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(7),
        marginRight: scaleSize(6), backgroundColor: colors.card, maxWidth: scaleSize(120),
    },
    productChipText: { fontSize: scaleFont(12), color: colors.text, fontWeight: '500' },
    itemRow:        { flexDirection: 'row', alignItems: 'flex-start' },
    totalRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        borderRadius: scaleSize(12), borderWidth: 1,
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(14),
    },
    totalLabel:     { fontSize: scaleFont(14), fontWeight: '600' },
    totalValue:     { fontSize: scaleFont(20), fontWeight: '800' },
    chipRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8), marginBottom: scaleSize(14) },
    chip: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(16),
    },
    chipText:       { fontSize: scaleFont(12), fontWeight: '700' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText:     { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
    creditToggle: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
    },
    creditLabel: { fontSize: scaleFont(14), fontWeight: '600' },
    creditSub:   { fontSize: scaleFont(11), marginTop: scaleSize(2) },
});

export default PurchaseFormScreen;
