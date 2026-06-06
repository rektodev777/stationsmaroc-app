import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPurchaseById, createPurchase, updatePurchase } from '../../services/purchaseService';
import { getProducts } from '../../services/productService';
import { getSuppliers } from '../../services/supplierService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';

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
    });
    const [suppliers, setSuppliers]     = useState([]);
    const [products,  setProducts]      = useState([]);
    const [errors,    setErrors]        = useState({});
    const [loading,   setLoading]       = useState(true);
    const [submitting,setSubmitting]    = useState(false);
    const [showSupplierPicker, setShowSupplierPicker] = useState(false);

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
            <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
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

                        <FieldLabel label="Date d'achat *" error={errors.purchase_date} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.purchase_date}
                                onChangeText={v => setField('purchase_date', v)}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>
                    </SectionCard>

                    {/* ── Produit ── */}
                    <SectionCard title="PRODUIT" icon="cube-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        <FieldLabel label="Produit *" error={errors.product_id} scaleFont={scaleFont} colors={colors} />
                        {isView ? (
                            <View style={s.readonlyField}>
                                <Text style={[s.readonlyText, { color: colors.text }]}>{selectedProduct ? selectedProduct.name : 'Inconnu'}</Text>
                            </View>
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
                                <FieldLabel label="Quantité *" error={errors.quantity} scaleFont={scaleFont} colors={colors} />
                                <View style={[s.inputRow, { marginBottom: 0 }, isView && { backgroundColor: colors.surface2 }]}>
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        value={form.quantity}
                                        onChangeText={v => setField('quantity', v)}
                                        keyboardType="numeric"
                                        editable={!isView}
                                    />
                                </View>
                            </View>
                            <View style={{ flex: 2, marginHorizontal: scaleSize(8) }}>
                                <FieldLabel label="Prix unit. *" error={errors.price_per_unit} scaleFont={scaleFont} colors={colors} />
                                <View style={[s.inputRow, { marginBottom: 0 }, isView && { backgroundColor: colors.surface2 }]}>
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        value={form.price_per_unit}
                                        onChangeText={v => setField('price_per_unit', v)}
                                        keyboardType="decimal-pad"
                                        editable={!isView}
                                    />
                                </View>
                            </View>
                            <View style={{ flex: 1 }}>
                                <FieldLabel label="TVA %" scaleFont={scaleFont} colors={colors} />
                                <View style={[s.inputRow, { marginBottom: 0 }, isView && { backgroundColor: colors.surface2 }]}>
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        value={form.tva}
                                        onChangeText={v => setField('tva', v)}
                                        keyboardType="decimal-pad"
                                        editable={!isView}
                                    />
                                </View>
                            </View>
                        </View>

                        <View style={[s.totalRow, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '30', marginTop: scaleSize(12) }]}>
                            <Text style={[s.totalLabel, { color: colors.textSecondary }]}>Total TTC</Text>
                            <Text style={[s.totalValue, { color: colors.primary }]}>{totalAmount} MAD</Text>
                        </View>
                    </SectionCard>

                    {/* ── Paiement ── */}
                    <SectionCard title="PAIEMENT" icon="card-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        <FieldLabel label="Montant payé *" error={errors.amount} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="wallet-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.amount}
                                onChangeText={v => setField('amount', v)}
                                placeholder={totalAmount}
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                editable={!isView}
                            />
                            <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                        </View>

                        <FieldLabel label="Mode de paiement *" scaleFont={scaleFont} colors={colors} />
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
                                        <Ionicons name={pm.icon} size={scaleSize(14)} color={isActive ? '#fff' : colors.primary} style={{ marginRight: scaleSize(4) }} />
                                        <Text style={[s.chipText, { color: isActive ? '#fff' : colors.primary }]}>
                                            {pm.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <FieldLabel label="Date de paiement *" error={errors.payment_date} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.payment_date}
                                onChangeText={v => setField('payment_date', v)}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>
                    </SectionCard>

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

// ── Sous-composants ────────────────────────────────────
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
    currencyLabel:  { fontSize: scaleFont(13), fontWeight: '600', marginLeft: scaleSize(8) },
    readonlyField: {
        backgroundColor: colors.surface2, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    readonlyText:   { fontSize: scaleFont(14) },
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
});

export default PurchaseFormScreen;
