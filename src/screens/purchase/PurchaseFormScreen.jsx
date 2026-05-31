import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, ScrollView,
    TouchableOpacity, ActivityIndicator, TextInput,
    KeyboardAvoidingView, Platform, Alert, Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPurchaseById, createPurchase, updatePurchase } from '../../services/purchaseService';
import { getProducts } from '../../services/productService';
import { getSuppliers } from '../../services/supplierService';
import { useAppTheme } from '../../theme/theme';
import Header from '../../components/Header';

const { width: SW } = Dimensions.get('window');

const PAYMENT_STATUSES = [
    { label: 'Non payé',          value: 'unpaid',          color: '#DC2626' },
    { label: 'Partiel',           value: 'partially_paid',  color: '#D97706' },
    { label: 'Payé',              value: 'paid',            color: '#059669' },
];

const PurchaseFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { purchaseId, mode = 'create', onGoBack } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        supplier_id:    null,
        date:           new Date().toISOString().split('T')[0],
        reference:      '',
        items:          [{ product_id: null, quantity: '1', price: '', total: '0.00' }],
        notes:          '',
        payment_status: 'unpaid',
    });
    const [suppliers, setSuppliers]     = useState([]);
    const [products,  setProducts]      = useState([]);
    const [errors,    setErrors]        = useState({});
    const [loading,   setLoading]       = useState(true);
    const [submitting,setSubmitting]    = useState(false);
    const [showSupplierPicker, setShowSupplierPicker] = useState(false);
    const [showStatusPicker,   setShowStatusPicker]   = useState(false);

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
                    setForm({
                        supplier_id:    p.supplier_id,
                        date:           p.date,
                        reference:      p.reference || '',
                        items:          (p.items || []).map(i => ({
                            product_id: i.product ? i.product.id : i.product_id,
                            quantity:   i.quantity.toString(),
                            price:      i.price.toString(),
                            total:      (parseFloat(i.quantity) * parseFloat(i.price)).toFixed(2),
                        })),
                        notes:          p.notes || '',
                        payment_status: p.payment_status,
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

    const setItem = (idx, key, val) => {
        const items = [...form.items];
        items[idx] = { ...items[idx], [key]: val };
        if (key === 'product_id') {
            const prod = products.find(p => p.id === val);
            if (prod) items[idx].price = (prod.purchase_price || prod.price || '').toString();
        }
        const qty = parseFloat(items[idx].quantity) || 0;
        const prc = parseFloat(items[idx].price)    || 0;
        items[idx].total = (qty * prc).toFixed(2);
        setField('items', items);
    };

    const addItem = () => setField('items', [...form.items, { product_id: null, quantity: '1', price: '', total: '0.00' }]);

    const removeItem = idx => {
        if (form.items.length > 1) setField('items', form.items.filter((_, i) => i !== idx));
    };

    const totalAmount = useMemo(() =>
        form.items.reduce((s, i) => s + parseFloat(i.total || 0), 0).toFixed(2),
        [form.items]
    );

    const validate = () => {
        const e = {};
        if (!form.supplier_id) e.supplier_id = 'Fournisseur requis';
        if (!form.date)        e.date         = 'Date requise';
        const itemErrs = form.items.map(i => {
            const ie = {};
            if (!i.product_id)                    ie.product_id = 'Requis';
            if (!i.quantity || parseFloat(i.quantity) <= 0) ie.quantity = 'Invalide';
            if (i.price === '' || parseFloat(i.price) < 0)  ie.price    = 'Invalide';
            return ie;
        });
        if (itemErrs.some(ie => Object.keys(ie).length > 0)) e.items = itemErrs;
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                ...form,
                total_amount: totalAmount,
                items: form.items.map(({ product_id, quantity, price }) => ({ product_id, quantity, price })),
            };
            if (isEdit) await updatePurchase(purchaseId, payload, navigation);
            else        await createPurchase(payload, navigation);
            if (onGoBack) onGoBack();
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const selectedSupplier = suppliers.find(s => s.id === form.supplier_id);
    const selectedStatus   = PAYMENT_STATUSES.find(st => st.value === form.payment_status);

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

                        <FieldLabel label="Référence" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="document-text-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.reference}
                                onChangeText={v => setField('reference', v)}
                                placeholder="Référence optionnelle"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>
                    </SectionCard>

                    {/* ── Articles ── */}
                    <SectionCard title="ARTICLES" icon="cube-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        {form.items.map((item, idx) => {
                            const prod = products.find(p => p.id === item.product_id);
                            const itemErr = (errors.items && errors.items[idx]) || {};
                            return (
                                <View key={idx} style={s.itemCard}>
                                    <View style={s.itemHeader}>
                                        <Text style={[s.itemNum, { color: colors.primary }]}>Article {idx + 1}</Text>
                                        {!isView && form.items.length > 1 && (
                                            <TouchableOpacity onPress={() => removeItem(idx)} style={s.removeBtn}>
                                                <Ionicons name="trash-outline" size={scaleSize(16)} color={colors.danger} />
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {/* Produit */}
                                    <FieldLabel label="Produit *" error={itemErr.product_id} scaleFont={scaleFont} colors={colors} />
                                    {isView ? (
                                        <View style={s.readonlyField}>
                                            <Text style={[s.readonlyText, { color: colors.text }]}>{prod ? prod.name : 'Inconnu'}</Text>
                                        </View>
                                    ) : (
                                        <View style={s.productScroll}>
                                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: scaleSize(8) }}>
                                                {products.map(p => (
                                                    <TouchableOpacity
                                                        key={p.id}
                                                        style={[s.productChip, item.product_id === p.id && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                                        onPress={() => setItem(idx, 'product_id', p.id)}
                                                    >
                                                        <Text style={[s.productChipText, item.product_id === p.id && { color: '#fff' }]} numberOfLines={1}>
                                                            {p.name}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                        </View>
                                    )}

                                    {/* Qté / Prix / Total */}
                                    <View style={s.itemRow}>
                                        <View style={{ flex: 1 }}>
                                            <FieldLabel label="Qté *" error={itemErr.quantity} scaleFont={scaleFont} colors={colors} />
                                            <View style={[s.inputRow, { marginBottom: 0 }, isView && { backgroundColor: colors.surface2 }]}>
                                                <TextInput
                                                    style={[s.input, { color: colors.text }]}
                                                    value={item.quantity}
                                                    onChangeText={v => setItem(idx, 'quantity', v)}
                                                    keyboardType="numeric"
                                                    editable={!isView}
                                                />
                                            </View>
                                        </View>
                                        <View style={{ flex: 2, marginHorizontal: scaleSize(8) }}>
                                            <FieldLabel label="Prix unit. *" error={itemErr.price} scaleFont={scaleFont} colors={colors} />
                                            <View style={[s.inputRow, { marginBottom: 0 }, isView && { backgroundColor: colors.surface2 }]}>
                                                <TextInput
                                                    style={[s.input, { color: colors.text }]}
                                                    value={item.price}
                                                    onChangeText={v => setItem(idx, 'price', v)}
                                                    keyboardType="decimal-pad"
                                                    editable={!isView}
                                                />
                                            </View>
                                        </View>
                                        <View style={{ flex: 2 }}>
                                            <FieldLabel label="Total" scaleFont={scaleFont} colors={colors} />
                                            <View style={[s.inputRow, { marginBottom: 0, backgroundColor: colors.primary + '08' }]}>
                                                <Text style={[s.input, { color: colors.primary, fontWeight: '700', lineHeight: scaleSize(20) }]}>
                                                    {item.total}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            );
                        })}

                        {!isView && (
                            <TouchableOpacity style={[s.addItemBtn, { borderColor: colors.primary }]} onPress={addItem}>
                                <Ionicons name="add-circle-outline" size={scaleSize(20)} color={colors.primary} />
                                <Text style={[s.addItemText, { color: colors.primary }]}>Ajouter un article</Text>
                            </TouchableOpacity>
                        )}

                        {/* Total général */}
                        <View style={[s.totalRow, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '30' }]}>
                            <Text style={[s.totalLabel, { color: colors.textSecondary }]}>Total général</Text>
                            <Text style={[s.totalValue, { color: colors.primary }]}>{totalAmount} MAD</Text>
                        </View>
                    </SectionCard>

                    {/* ── Paiement & Notes ── */}
                    <SectionCard title="PAIEMENT" icon="card-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        <FieldLabel label="Statut du paiement" scaleFont={scaleFont} colors={colors} />
                        <View style={s.statusRow}>
                            {PAYMENT_STATUSES.map(st => (
                                <TouchableOpacity
                                    key={st.value}
                                    style={[
                                        s.statusChip,
                                        { borderColor: st.color },
                                        form.payment_status === st.value && { backgroundColor: st.color },
                                        isView && form.payment_status !== st.value && { opacity: 0.4 },
                                    ]}
                                    onPress={() => !isView && setField('payment_status', st.value)}
                                    disabled={isView}
                                >
                                    <Text style={[
                                        s.statusChipText,
                                        { color: form.payment_status === st.value ? '#fff' : st.color }
                                    ]}>
                                        {st.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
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
    readonlyField: {
        backgroundColor: colors.surface2, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    readonlyText:   { fontSize: scaleFont(14) },
    itemCard: {
        backgroundColor: colors.surface2, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        padding: scaleSize(12), marginBottom: scaleSize(10),
    },
    itemHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(10) },
    itemNum:        { fontSize: scaleFont(12), fontWeight: '700', letterSpacing: 0.5 },
    removeBtn:      { padding: scaleSize(4) },
    productScroll:  { marginBottom: scaleSize(10) },
    productChip: {
        borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(7),
        marginRight: scaleSize(6), backgroundColor: colors.card, maxWidth: scaleSize(120),
    },
    productChipText: { fontSize: scaleFont(12), color: colors.text, fontWeight: '500' },
    itemRow:        { flexDirection: 'row', alignItems: 'flex-start' },
    addItemBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderRadius: scaleSize(12), borderWidth: 1.5, borderStyle: 'dashed',
        paddingVertical: scaleSize(12), marginTop: scaleSize(4), gap: scaleSize(8),
    },
    addItemText:    { fontSize: scaleFont(14), fontWeight: '600' },
    totalRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        borderRadius: scaleSize(12), borderWidth: 1,
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(14),
        marginTop: scaleSize(12),
    },
    totalLabel:     { fontSize: scaleFont(14), fontWeight: '600' },
    totalValue:     { fontSize: scaleFont(20), fontWeight: '800' },
    statusRow:      { flexDirection: 'row', gap: scaleSize(8), marginBottom: scaleSize(14) },
    statusChip: {
        flex: 1, borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingVertical: scaleSize(10), alignItems: 'center',
    },
    statusChipText: { fontSize: scaleFont(12), fontWeight: '700' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText:     { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default PurchaseFormScreen;