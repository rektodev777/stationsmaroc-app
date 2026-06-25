import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Platform, Image, KeyboardAvoidingView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { createSale, updateSale, getSaleById } from '../../services/saleService';
import { getUsers } from '../../services/userService';
import { getProducts } from '../../services/productService';
import { getCustomers } from '../../services/customerService';
import { getBornes } from '../../services/borneService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import DatePickerField from '../../components/DatePickerField'
import Header from '../../components/Header';
import FormLabel from '../../components/FormLabel';
import ImagePickerModal from '../../components/ImagePickerModal';

const STEPS = [
    { key: 'shift',    label: 'Shift',    icon: 'calendar-text' },
    { key: 'products', label: 'Produits', icon: 'package-variant' },
    { key: 'tpe',      label: 'TPE',      icon: 'credit-card' },
    { key: 'credits',  label: 'Crédits',  icon: 'bank' },
    { key: 'confirm',  label: 'Confirmer', icon: 'check-circle' },
];

const SaleFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors, isTablet } = useAppTheme();
    const { mode = 'create', saleId = null } = route.params || {};
    const isEdit = mode === 'edit' && !!saleId;
    const isView = mode === 'view' && !!saleId;
    const scrollRef = useRef(null);

    const [step, setStep] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [users, setUsers] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [bornes, setBornes] = useState([]);

    const [dateDebut, setDateDebut] = useState(new Date().toISOString().split('T')[0]);
    const [dateFin, setDateFin] = useState(new Date().toISOString().split('T')[0]);
    const [selectedUserIds, setSelectedUserIds] = useState([]);
    const [productData, setProductData] = useState({});
    const [nbVentesTPE, setNbVentesTPE] = useState('');
    const [totalTPE, setTotalTPE] = useState('');
    const [tpeAttachments, setTpeAttachments] = useState([]);
    const [credits, setCredits] = useState([]);
    const [errors, setErrors] = useState({});
    const [imageModal, setImageModal] = useState(null);
    const [activeProductIdx, setActiveProductIdx] = useState(0);

    useEffect(() => {
        (async () => {
            try {
                const [u, p, c, b, sale] = await Promise.all([
                    getUsers(navigation),
                    getProducts(navigation),
                    getCustomers(),
                    getBornes(),
                    saleId ? getSaleById(saleId, navigation) : Promise.resolve(null),
                ]);
                setUsers(Array.isArray(u) ? u : []);
                setAllProducts(Array.isArray(p) ? p : []);
                setCustomers(Array.isArray(c) ? c : []);
                setBornes(Array.isArray(b) ? b : []);
                if (sale) hydrateSale(sale);
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        })();
    }, [saleId]);

    const toggleUser = (id) => {
        setSelectedUserIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const setProductQty = (productId, quantity) => {
        setProductData(prev => ({ ...prev, [productId]: { ...prev[productId], quantity } }));
    };

    const setBorneQty = (productId, borneId, quantity) => {
        setProductData(prev => {
            const p = prev[productId] || {};
            return { ...prev, [productId]: { ...p, bornes: { ...p.bornes, [borneId]: { ...(p.bornes?.[borneId] || {}), quantity } } } };
        });
    };

    const setBorneImage = (productId, borneId, image) => {
        setProductData(prev => {
            const p = prev[productId] || {};
            return { ...prev, [productId]: { ...p, bornes: { ...p.bornes, [borneId]: { ...(p.bornes?.[borneId] || {}), image } } } };
        });
    };

    const pickImage = useCallback(async (source) => {
        if (!imageModal) return;
        const { type, productId, borneId, creditIdx } = imageModal;
        setImageModal(null);

        try {
            let result;
            if (source === 'camera') {
                await ImagePicker.requestCameraPermissionsAsync();
                result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.7 });
            } else {
                await ImagePicker.requestMediaLibraryPermissionsAsync();
                result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.7 });
            }
            if (result?.canceled || !result?.assets?.[0]) return;
            const asset = result.assets[0];
            const file = { uri: asset.uri, name: asset.fileName || `file_${Date.now()}.jpg`, type: asset.mimeType || 'image/jpeg' };

            if (type === 'borne' && productId && borneId) {
                setBorneImage(productId, borneId, file);
            } else if (type === 'tpe') {
                setTpeAttachments(prev => [...prev, file]);
            } else if (type === 'credit' && creditIdx !== undefined) {
                setCredits(prev => prev.map((c, i) => i === creditIdx ? { ...c, attachment: file } : c));
            }
        } catch (e) { Alert.alert('Erreur', "Impossible d'accéder à la source d'image"); }
    }, [imageModal]);

    const removeTpeAttachment = (index) => {
        setTpeAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const updateCredit = (index, field, value) => {
        setCredits(prev => prev.map((c, i) => i === index ? { ...c, [field]: value } : c));
    };

    const addCredit = () => {
        setCredits(prev => [...prev, { client: '', montant: '', attachment: null }]);
    };

    const removeCredit = (index) => {
        setCredits(prev => prev.filter((_, i) => i !== index));
    };

    const hydrateSale = (sale) => {
        const shift = sale.shift || {};
        const productSales = sale.product_sales || sale.productSales || [];
        const saleCredits = sale.credits || [];
        const tpe = Array.isArray(sale.tpe) ? sale.tpe[0] : sale.tpe;

        if (shift.date_debut) setDateDebut(String(shift.date_debut).slice(0, 10));
        if (shift.date_fin) setDateFin(String(shift.date_fin).slice(0, 10));
        setSelectedUserIds((shift.users || []).map(u => u.id));

        const nextProductData = {};
        productSales.forEach(ps => {
            const productId = ps.product_id || ps.product?.id;
            if (!productId) return;
            const current = nextProductData[productId] || {};
            if (ps.borne_id) {
                current.bornes = {
                    ...(current.bornes || {}),
                    [ps.borne_id]: {
                        quantity: String(ps.litre_after ?? ps.quantity ?? ''),
                        existingImage: ps.image || null,
                    },
                };
            } else {
                current.quantity = String(ps.quantity ?? '');
            }
            nextProductData[productId] = current;
        });
        setProductData(nextProductData);

        setNbVentesTPE(tpe?.nombre_vente_tpe != null ? String(tpe.nombre_vente_tpe) : '');
        setTotalTPE(tpe?.total != null ? String(tpe.total) : '');
        setTpeAttachments((tpe?.images || []).map((img, idx) => ({
            name: `Pièce TPE ${idx + 1}`,
            existingImage: img.image,
        })));

        setCredits(saleCredits.map(credit => ({
            id: credit.id,
            client: credit.customer_id || credit.customer?.id || '',
            montant: credit.montant != null ? String(credit.montant) : '',
            attachment: null,
            existingImage: credit.image || null,
        })));
    };

    const validateStep = () => {
        const e = {};
        switch (step) {
            case 0:
                if (!dateDebut) e.dateDebut = 'Date début requise';
                if (!dateFin) e.dateFin = 'Date fin requise';
                if (dateDebut && dateFin && dateDebut > dateFin) e.dateFin = 'Doit être >= date début';
                if (selectedUserIds.length === 0) e.users = 'Sélectionner au moins un pompiste';
                break;
            case 1:
                let hasAny = false;
                allProducts.forEach(p => {
                    const pd = productData[p.id] || {};
                    const qty = parseFloat(pd.quantity) || 0;
                    let hasEntry = qty > 0;
                    if (p.borne_active && pd.bornes) {
                        Object.entries(pd.bornes).forEach(([bid, bd]) => {
                            if (parseFloat(bd?.quantity) > 0) hasEntry = true;
                        });
                    }
                    if (hasEntry) hasAny = true;
                });
                if (!hasAny) e.products = 'Renseigner au moins un produit ou une borne';
                break;
            case 2:
                const tpe = parseInt(nbVentesTPE) || 0;
                if (tpe < 0) e.nbVentesTPE = 'Nombre invalide';
                if (parseFloat(totalTPE) < 0) e.totalTPE = 'Montant invalide';
                if (tpe > 0 && !totalTPE) e.totalTPE = 'Montant TPE requis';
                break;
            case 3:
                credits.forEach((c, i) => {
                    if (!c.client) e[`credit_${i}_client`] = 'Client requis';
                    if (!c.montant || parseFloat(c.montant) <= 0) e[`credit_${i}_montant`] = 'Montant requis';
                });
                break;
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const nextStep = () => {
        if (!validateStep()) return;
        setErrors({});
        setStep(s => Math.min(s + 1, STEPS.length - 1));
    };

    const prevStep = () => {
        setErrors({});
        setStep(s => Math.max(s - 1, 0));
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            const payload = {
                dateDebut, dateFin,
                userIds: selectedUserIds,
                nbVentesTPE: parseInt(nbVentesTPE) || 0,
                total: parseFloat(totalTPE) || 0,
                tpeAttachments,
                nbCredits: credits.length,
                credits: credits.map(c => ({
                    id: c.id,
                    client: parseInt(c.client),
                    montant: parseFloat(c.montant),
                    attachment: c.attachment,
                })),
                products: Object.entries(productData).map(([pid, pd]) => ({
                    id: parseInt(pid),
                    quantity: pd.quantity ? parseFloat(pd.quantity) : undefined,
                    bornes: Object.entries(pd.bornes || {})
                        .filter(([, bd]) => bd?.quantity && parseFloat(bd.quantity) > 0)
                        .map(([bid, bd]) => ({
                            id: parseInt(bid),
                            quantity: parseFloat(bd.quantity),
                            image: bd.image,
                        })),
                })).filter(p => p.quantity || p.bornes.length > 0),
            };
            if (isEdit) {
                await updateSale(saleId, payload, navigation);
            } else {
                await createSale(payload, navigation);
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.response?.data?.message || e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (loading) {
        return (
            <SafeAreaView style={s.container}>
                <Header title={isEdit ? 'Modifier vente' : isView ? 'Détail vente' : 'Nouvelle vente'} showBackButton />
                <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
            </SafeAreaView>
        );
    }

    const renderStepIndicator = () => (
        <View style={s.stepsBar}>
            {STEPS.map((st, i) => {
                const done = i < step;
                const active = i === step;
                return (
                    <TouchableOpacity key={st.key} style={s.stepBtn} onPress={() => { if (i < step) setStep(i); }} activeOpacity={0.7}>
                        <View style={[s.stepDot, done && s.stepDotDone, active && s.stepDotActive]}>
                            {done ? <Ionicons name="checkmark" size={scaleSize(12)} color="#fff" /> : <Text style={[s.stepNum, active && { color: '#fff' }]}>{i + 1}</Text>}
                        </View>
                        <Text style={[s.stepLabel, (done || active) && { color: colors.primary, fontWeight: '700' }]}>{st.label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );

    const renderNavigation = (stepIdx) => (
        <View style={s.navRow}>
            {stepIdx > 0 && (
                <TouchableOpacity style={s.navBtnBack} onPress={prevStep} activeOpacity={0.7}>
                    <Ionicons name="arrow-back" size={scaleSize(16)} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: '600', fontSize: scaleFont(13) }}>Retour</Text>
                </TouchableOpacity>
            )}
            <View style={{ flex: 1 }} />
            {stepIdx === STEPS.length - 1 ? (
                <TouchableOpacity style={s.navBtnNext} onPress={handleSubmit} disabled={submitting} activeOpacity={0.8}>
                    {submitting ? <ActivityIndicator color="#fff" size="small" /> : (
                        <>
                            <Text style={s.navBtnNextTxt}>{isEdit ? 'Enregistrer la vente' : 'Confirmer la vente'}</Text>
                            <Ionicons name="checkmark-circle" size={scaleSize(18)} color="#fff" />
                        </>
                    )}
                </TouchableOpacity>
            ) : (
                <TouchableOpacity style={s.navBtnNext} onPress={nextStep} activeOpacity={0.8}>
                    <Text style={s.navBtnNextTxt}>Suivant</Text>
                    <Ionicons name="arrow-forward" size={scaleSize(16)} color="#fff" />
                </TouchableOpacity>
            )}
        </View>
    );

    /* ── Step 0: Shift ───────────────────────────────────── */
    const renderShift = () => (
        <>
            <View style={s.card}>
                <View style={s.cardHeader}>
                    <MaterialCommunityIcons name="calendar-text" size={scaleSize(18)} color={colors.primary} />
                    <Text style={s.cardTitle}>Période</Text>
                </View>
                <View style={s.formRow}>
                    <View style={s.halfField}>
                        <FormLabel label="Date début *" error={errors.dateDebut} />
                        <DatePickerField value={dateDebut} onChange={v => { setDateDebut(v); if (errors.dateDebut) setErrors(p => ({ ...p, dateDebut: null })); }} />
                    </View>
                    <View style={s.halfField}>
                        <FormLabel label="Date fin *" error={errors.dateFin} />
                        <DatePickerField value={dateFin} onChange={v => { setDateFin(v); if (errors.dateFin) setErrors(p => ({ ...p, dateFin: null })); }} />
                    </View>
                </View>
            </View>

            <View style={s.card}>
                <View style={s.cardHeader}>
                    <Ionicons name="people-outline" size={scaleSize(18)} color={colors.primary} />
                    <Text style={s.cardTitle}>Pompiste(s)</Text>
                </View>
                <FormLabel label="Sélectionner les pompistes *" error={errors.users} />
                {users.map(u => {
                    const sel = selectedUserIds.includes(u.id);
                    return (
                        <TouchableOpacity key={u.id} style={[s.checkRow, sel && s.checkRowSel]} onPress={() => toggleUser(u.id)} activeOpacity={0.7}>
                            <View style={[s.checkBox, sel && s.checkBoxSel]}>
                                {sel && <Ionicons name="checkmark" size={scaleSize(12)} color="#fff" />}
                            </View>
                            <View style={s.checkInfo}>
                                <Text style={[s.checkLabel, sel && { fontWeight: '700' }]}>{u.name}</Text>
                                <Text style={s.checkSub}>{u.email}</Text>
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </>
    );

    /* ── Step 1: Products ────────────────────────────────── */
    const renderProducts = () => {
        const prodProgress = allProducts.length > 0 ? ((activeProductIdx + 1) / allProducts.length) * 100 : 0;
        const activeProduct = allProducts[activeProductIdx];
        const pd = activeProduct ? (productData[activeProduct.id] || {}) : {};
        return (
            <View style={s.card}>
                <View style={s.cardHeader}>
                    <MaterialCommunityIcons name="package-variant" size={scaleSize(18)} color={colors.primary} />
                    <Text style={s.cardTitle}>Produits</Text>
                </View>
                {errors.products && <Text style={s.errTxt}>{errors.products}</Text>}

                {allProducts.length > 0 && (
                    <>
                        <View style={s.progressBarBg}>
                            <View style={[s.progressBarFill, { width: `${prodProgress}%` }]} />
                        </View>

                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.productTabs}>
                            {allProducts.map((p, i) => {
                                const d = productData[p.id] || {};
                                const hasData = !!((d.quantity && parseFloat(d.quantity) > 0) || (d.bornes && Object.values(d.bornes).some(b => parseFloat(b?.quantity) > 0)));
                                return (
                                    <TouchableOpacity key={p.id}
                                        style={[s.productTab, activeProductIdx === i && s.productTabActive, hasData && !(activeProductIdx === i) && s.productTabDone]}
                                        onPress={() => setActiveProductIdx(i)}>
                                        <MaterialCommunityIcons name={hasData ? 'check-circle' : (p.borne_active ? 'gas-station' : 'package-variant')} size={scaleSize(14)} color={activeProductIdx === i ? '#fff' : (hasData ? colors.success : colors.textMuted)} />
                                        <Text style={[s.productTabTxt, activeProductIdx === i && { color: '#fff' }, hasData && !(activeProductIdx === i) && { color: colors.success }]}>{p.name}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        {activeProduct && (
                            <View style={s.productDetail}>
                                <View style={s.productDetailHeader}>
                                    <View>
                                        <Text style={s.productDetailName}>{activeProduct.name}</Text>
                                        <Text style={{ fontSize: scaleFont(11), color: colors.textMuted }}>{activeProduct.sale_price} MAD / unité</Text>
                                    </View>
                                    <View style={s.productNavArrows}>
                                        {activeProductIdx > 0 && (
                                            <TouchableOpacity onPress={() => setActiveProductIdx(i => i - 1)} style={s.navArrow}>
                                                <Ionicons name="chevron-back" size={scaleSize(18)} color={colors.primary} />
                                            </TouchableOpacity>
                                        )}
                                        {activeProductIdx < allProducts.length - 1 && (
                                            <TouchableOpacity onPress={() => setActiveProductIdx(i => i + 1)} style={s.navArrow}>
                                                <Ionicons name="chevron-forward" size={scaleSize(18)} color={colors.primary} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>

                                {!activeProduct.borne_active && (
                                    <View style={{ marginTop: scaleSize(10) }}>
                                        <FormLabel label="Quantité vendue" />
                                        <TextInput style={s.input} value={pd.quantity || ''} onChangeText={v => setProductQty(activeProduct.id, v)} placeholder="0" keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
                                    </View>
                                )}

                                {activeProduct.borne_active && (
                                    <>
                                        <View style={{ marginTop: scaleSize(10) }}>
                                            <FormLabel label="Quantité (hors borne)" />
                                            <TextInput style={s.input} value={pd.quantity || ''} onChangeText={v => setProductQty(activeProduct.id, v)} placeholder="0" keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
                                        </View>
                                        <Text style={{ fontSize: scaleFont(12), fontWeight: '700', color: colors.text, marginTop: scaleSize(14), marginBottom: scaleSize(6) }}>
                                            <MaterialCommunityIcons name="gas-station" size={scaleSize(13)} color={colors.primary} /> Bornes associées
                                        </Text>
                                        {bornes.map(b => {
                                            const bd = pd.bornes?.[b.id] || {};
                                            const qty = bd.quantity || '';
                                            return (
                                                <View key={b.id} style={[s.borneRow, qty && parseFloat(qty) > 0 && s.borneRowActive]}>
                                                    <View style={s.borneInfo}>
                                                        <Text style={{ fontSize: scaleFont(13), color: colors.text, fontWeight: qty && parseFloat(qty) > 0 ? '700' : '500' }}>{b.name}</Text>
                                                        <Text style={{ fontSize: scaleFont(11), color: colors.textMuted }}>Avant: {b.litre}L</Text>
                                                    </View>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(4) }}>
                                                        <TextInput style={s.borneQtyInput} value={qty} onChangeText={v => setBorneQty(activeProduct.id, b.id, v)} placeholder="Après (L)" keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
                                                        <TouchableOpacity onPress={() => setImageModal({ type: 'borne', productId: activeProduct.id, borneId: b.id })}>
                                                            <Ionicons name={bd.image ? 'image' : 'camera-outline'} size={scaleSize(20)} color={bd.image ? colors.success : colors.textMuted} />
                                                        </TouchableOpacity>
                                                    </View>
                                                </View>
                                            );
                                        })}
                                    </>
                                )}
                            </View>
                        )}

                        <View style={s.productCounter}>
                            {allProducts.map((_, i) => (
                                <View key={i} style={[s.dot, activeProductIdx === i && s.dotActive, (productData[allProducts[i]?.id] && ((productData[allProducts[i].id]?.quantity && parseFloat(productData[allProducts[i].id].quantity) > 0) || (productData[allProducts[i].id]?.bornes && Object.values(productData[allProducts[i].id].bornes).some(b => parseFloat(b?.quantity) > 0)))) && s.dotDone]} />
                            ))}
                        </View>
                    </>
                )}
            </View>
        );
    };

    /* ── Step 2: TPE ─────────────────────────────────────── */
    const renderTPE = () => (
        <View style={s.card}>
            <View style={s.cardHeader}>
                <MaterialCommunityIcons name="credit-card" size={scaleSize(18)} color={colors.primary} />
                <Text style={s.cardTitle}>Paiements TPE</Text>
            </View>
            <View style={s.formRow}>
                <View style={s.halfField}>
                    <FormLabel label="Nb ventes TPE" error={errors.nbVentesTPE} />
                    <TextInput style={s.input} value={nbVentesTPE} onChangeText={setNbVentesTPE} placeholder="0" keyboardType="number-pad" placeholderTextColor={colors.textMuted} />
                </View>
                <View style={s.halfField}>
                    <FormLabel label="Total TPE *" error={errors.totalTPE} />
                    <TextInput style={s.input} value={totalTPE} onChangeText={setTotalTPE} placeholder="0.00" keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
                </View>
            </View>

            <View style={{ marginTop: scaleSize(8) }}>
                <FormLabel label="Pièces jointes" />
                {tpeAttachments.map((f, i) => (
                    <View key={i} style={s.fileRow}>
                        <Ionicons name="document-attach" size={scaleSize(16)} color={colors.primary} />
                        <Text style={{ flex: 1, fontSize: scaleFont(12), color: colors.text }}>{f.name}</Text>
                        <TouchableOpacity onPress={() => removeTpeAttachment(i)}>
                            <Ionicons name="close-circle" size={scaleSize(16)} color={colors.danger} />
                        </TouchableOpacity>
                    </View>
                ))}
                <TouchableOpacity style={s.addSmallBtn} onPress={() => setImageModal({ type: 'tpe' })}>
                    <Ionicons name="attach-outline" size={scaleSize(16)} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: scaleFont(13) }}>Ajouter une pièce jointe</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    /* ── Step 3: Credits ─────────────────────────────────── */
    const renderCredits = () => (
        <View style={s.card}>
            <View style={s.cardHeader}>
                <MaterialCommunityIcons name="bank" size={scaleSize(18)} color={colors.primary} />
                <Text style={s.cardTitle}>Crédits</Text>
                <Text style={s.cardBadge}>{credits.length}</Text>
            </View>

            {credits.length === 0 ? (
                <TouchableOpacity style={s.emptyState} onPress={addCredit} activeOpacity={0.7}>
                    <MaterialCommunityIcons name="bank" size={scaleSize(36)} color={colors.textMuted} />
                    <Text style={{ color: colors.textMuted, fontSize: scaleFont(14), marginTop: scaleSize(6) }}>Aucun crédit</Text>
                    <Text style={{ color: colors.primary, fontSize: scaleFont(13), fontWeight: '600', marginTop: scaleSize(4) }}>Ajouter un crédit</Text>
                </TouchableOpacity>
            ) : (
                credits.map((c, i) => (
                    <View key={i} style={s.creditCard}>
                        <View style={s.creditHeader}>
                            <Text style={{ fontWeight: '700', fontSize: scaleFont(14), color: colors.text }}>Crédit #{i + 1}</Text>
                            <TouchableOpacity onPress={() => removeCredit(i)}>
                                <Ionicons name="close-circle" size={scaleSize(20)} color={colors.danger} />
                            </TouchableOpacity>
                        </View>
                        <FormLabel label="Client *" error={errors[`credit_${i}_client`]} />
                        <View style={s.chipWrap}>
                            {customers.map(cust => {
                                const sel = c.client === cust.id;
                                return (
                                    <TouchableOpacity key={cust.id}
                                        style={[s.chip, sel && s.chipSel]}
                                        onPress={() => updateCredit(i, 'client', cust.id)}>
                                        <Text style={[s.chipTxt, sel && { color: '#fff' }]}>{cust.name}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        <FormLabel label="Montant *" error={errors[`credit_${i}_montant`]} />
                        <TextInput style={s.input} value={c.montant} onChangeText={v => updateCredit(i, 'montant', v)} placeholder="0.00" keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
                        <FormLabel label="Pièce jointe (facultatif)" />
                        {c.attachment ? (
                            <View style={s.fileRow}>
                                <Ionicons name="document-attach" size={scaleSize(16)} color={colors.primary} />
                                <Text style={{ flex: 1, fontSize: scaleFont(12), color: colors.text }}>{c.attachment.name}</Text>
                                <TouchableOpacity onPress={() => updateCredit(i, 'attachment', null)}>
                                    <Ionicons name="close-circle" size={scaleSize(16)} color={colors.danger} />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity style={s.addSmallBtn} onPress={() => setImageModal({ type: 'credit', creditIdx: i })}>
                                <Ionicons name="attach-outline" size={scaleSize(16)} color={colors.primary} />
                                <Text style={{ color: colors.primary, fontSize: scaleFont(13) }}>Ajouter</Text>
                            </TouchableOpacity>
                        )}
                        {i < credits.length - 1 && <View style={s.divider} />}
                    </View>
                ))
            )}

            <TouchableOpacity style={s.addBtn} onPress={addCredit} activeOpacity={0.7}>
                <Ionicons name="add-circle" size={scaleSize(18)} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: scaleFont(14), fontWeight: '600' }}>Ajouter un crédit</Text>
            </TouchableOpacity>
        </View>
    );

    /* ── Step 4: Confirm ─────────────────────────────────── */
    const renderConfirm = () => {
        const enteredProducts = allProducts.filter(p => {
            const pd = productData[p.id] || {};
            const qty = parseFloat(pd.quantity) || 0;
            const hasBorne = pd.bornes && Object.values(pd.bornes).some(b => parseFloat(b?.quantity) > 0);
            return qty > 0 || hasBorne;
        });
        const totalProd = enteredProducts.reduce((sum, p) => {
            const pd = productData[p.id] || {};
            const qty = parseFloat(pd.quantity) || 0;
            let s = sum + qty * p.sale_price;
            if (pd.bornes) {
                Object.entries(pd.bornes).forEach(([, bd]) => {
                    if (bd?.quantity) s += parseFloat(bd.quantity) * p.sale_price;
                });
            }
            return s;
        }, 0);
        const totalCreditsVal = credits.reduce((s, c) => s + (parseFloat(c.montant) || 0), 0);
        const totalTPEVal = parseFloat(totalTPE) || 0;
        const cash = totalProd - totalCreditsVal - totalTPEVal;

        return (
            <View style={s.card}>
                <View style={s.cardHeader}>
                    <Ionicons name="checkmark-circle" size={scaleSize(18)} color={colors.primary} />
                    <Text style={s.cardTitle}>Récapitulatif</Text>
                </View>

                <View style={s.summarySection}>
                    <Text style={s.summarySectionTitle}>Shift</Text>
                    <View style={s.summaryRow}><Text style={s.summaryLabel}>Période</Text><Text style={s.summaryValue}>{dateDebut} → {dateFin}</Text></View>
                    <View style={s.summaryRow}><Text style={s.summaryLabel}>Pompiste(s)</Text><Text style={s.summaryValue}>{selectedUserIds.map(id => users.find(u => u.id === id)?.name || '?').join(', ')}</Text></View>
                </View>

                <View style={s.summarySection}>
                    <Text style={s.summarySectionTitle}>Produits ({enteredProducts.length})</Text>
                    {enteredProducts.map(p => {
                        const pd = productData[p.id] || {};
                        const qty = parseFloat(pd.quantity) || 0;
                        let borneQty = 0;
                        const borneEntries = pd.bornes ? Object.entries(pd.bornes) : [];
                        borneEntries.forEach(([, bd]) => { if (bd?.quantity) borneQty += parseFloat(bd.quantity); });
                        const total = (qty + borneQty) * p.sale_price;
                        return (
                            <View key={p.id} style={s.summaryRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={s.summaryLabel}>{p.name}</Text>
                                    {qty > 0 && <Text style={{ fontSize: scaleFont(11), color: colors.textMuted }}>x{qty} (hors borne)</Text>}
                                    {borneEntries.map(([bid, bd]) => {
                                        const b = bornes.find(x => x.id === parseInt(bid));
                                        return <Text key={bid} style={{ fontSize: scaleFont(11), color: colors.textMuted }}>{b?.name || 'Borne'}: {bd.quantity}L</Text>;
                                    })}
                                </View>
                                <Text style={s.summaryValue}>{total.toFixed(2)} MAD</Text>
                            </View>
                        );
                    })}
                </View>

                {(parseInt(nbVentesTPE) || 0) > 0 && (
                    <View style={s.summarySection}>
                        <Text style={s.summarySectionTitle}>TPE</Text>
                        <View style={s.summaryRow}><Text style={s.summaryLabel}>{nbVentesTPE} vente(s)</Text><Text style={s.summaryValue}>{totalTPE} MAD</Text></View>
                    </View>
                )}

                {credits.length > 0 && (
                    <View style={s.summarySection}>
                        <Text style={s.summarySectionTitle}>Crédits ({credits.length})</Text>
                        {credits.map((c, i) => {
                            const client = customers.find(x => x.id === c.client);
                            return <View key={i} style={s.summaryRow}><Text style={s.summaryLabel}>{client?.name || 'Client #' + (i + 1)}</Text><Text style={s.summaryValue}>{parseFloat(c.montant).toFixed(2)} MAD</Text></View>;
                        })}
                    </View>
                )}

                <View style={s.divider} />
                <View style={s.summaryRow}><Text style={s.totalLabel}>Total produits</Text><Text style={s.totalValue}>{totalProd.toFixed(2)} MAD</Text></View>
                <View style={s.summaryRow}><Text style={s.summaryLabel}>- Crédits</Text><Text style={s.summaryValue}>-{totalCreditsVal.toFixed(2)} MAD</Text></View>
                <View style={s.summaryRow}><Text style={s.summaryLabel}>- TPE</Text><Text style={s.summaryValue}>-{totalTPEVal.toFixed(2)} MAD</Text></View>
                <View style={[s.summaryRow, { marginTop: scaleSize(6) }]}><Text style={[s.totalLabel, { color: colors.primary }]}>Espèce encaissée</Text><Text style={[s.totalValue, { color: colors.primary }]}>{cash.toFixed(2)} MAD</Text></View>
            </View>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title={isEdit ? 'Modifier vente' : isView ? 'Détail vente' : 'Nouvelle vente'} showBackButton />
            {renderStepIndicator()}
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: scaleSize(12), paddingBottom: scaleSize(80) }}>
                    {step === 0 && renderShift()}
                    {step === 1 && renderProducts()}
                    {step === 2 && renderTPE()}
                    {step === 3 && renderCredits()}
                    {step === 4 && renderConfirm()}
                </ScrollView>
            </KeyboardAvoidingView>
            {renderNavigation(step)}
            <ImagePickerModal visible={!!imageModal} onClose={() => setImageModal(null)} onSelect={pickImage} />
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    /* Steps bar */
    stepsBar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
        paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(6),
        backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    stepBtn: { alignItems: 'center', gap: scaleSize(3) },
    stepDot: {
        width: scaleSize(24), height: scaleSize(24), borderRadius: scaleSize(12),
        borderWidth: 2, borderColor: colors.border,
        justifyContent: 'center', alignItems: 'center',
        backgroundColor: colors.surface2,
    },
    stepDotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
    stepDotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    stepNum: { fontSize: scaleFont(10), fontWeight: '700', color: colors.textMuted },
    stepLabel: { fontSize: scaleFont(9), color: colors.textMuted, fontWeight: '500' },

    /* Card */
    card: {
        backgroundColor: colors.card, borderRadius: scaleSize(14),
        borderWidth: 1, borderColor: colors.border,
        padding: scaleSize(16), marginBottom: scaleSize(10), elevation: 1,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8), marginBottom: scaleSize(12) },
    cardTitle: { fontSize: scaleFont(15), fontWeight: '700', color: colors.text, flex: 1 },
    cardBadge: {
        backgroundColor: colors.primary, color: '#fff', fontSize: scaleFont(11), fontWeight: '700',
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(2), borderRadius: scaleSize(10),
        overflow: 'hidden',
    },

    /* Form */
    formRow: { flexDirection: 'row', gap: scaleSize(10) },
    halfField: { flex: 1 },
    input: {
        backgroundColor: colors.inputBg, borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(11),
        fontSize: scaleFont(14), color: colors.text,
    },
    errTxt: { fontSize: scaleFont(11), color: colors.danger, marginTop: scaleSize(2), marginBottom: scaleSize(4) },

    /* Check rows (users) */
    checkRow: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(10),
        paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(10),
        borderRadius: scaleSize(10), marginBottom: scaleSize(4),
        backgroundColor: colors.surface2,
    },
    checkRowSel: { backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary + '44' },
    checkBox: {
        width: scaleSize(20), height: scaleSize(20), borderRadius: scaleSize(5),
        borderWidth: 2, borderColor: colors.border,
        justifyContent: 'center', alignItems: 'center',
    },
    checkBoxSel: { backgroundColor: colors.primary, borderColor: colors.primary },
    checkInfo: { flex: 1 },
    checkLabel: { fontSize: scaleFont(14), color: colors.text, fontWeight: '500' },
    checkSub: { fontSize: scaleFont(11), color: colors.textMuted },

    /* Products */
    progressBarBg: { height: scaleSize(4), backgroundColor: colors.border, borderRadius: scaleSize(2), marginBottom: scaleSize(8) },
    progressBarFill: { height: '100%', backgroundColor: colors.primary, borderRadius: scaleSize(2) },
    productTabs: { marginBottom: scaleSize(10) },
    productTab: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(5),
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(7),
        borderRadius: scaleSize(8), backgroundColor: colors.surface2,
        marginRight: scaleSize(6), borderWidth: 1, borderColor: colors.border,
    },
    productTabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    productTabDone: { backgroundColor: colors.primarySoft, borderColor: colors.primary + '44' },
    productTabTxt: { fontSize: scaleFont(12), color: colors.textMuted, fontWeight: '600' },
    productDetail: { marginTop: scaleSize(4) },
    productDetailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    productDetailName: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text },
    productNavArrows: { flexDirection: 'row', gap: scaleSize(4) },
    navArrow: {
        padding: scaleSize(6), borderRadius: scaleSize(6),
        backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
    },
    productCounter: { flexDirection: 'row', justifyContent: 'center', gap: scaleSize(6), marginTop: scaleSize(10) },
    dot: { width: scaleSize(8), height: scaleSize(8), borderRadius: scaleSize(4), backgroundColor: colors.border },
    dotActive: { backgroundColor: colors.primary, width: scaleSize(20) },
    dotDone: { backgroundColor: colors.success },

    /* Bornes */
    borneRow: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: scaleSize(8), paddingHorizontal: scaleSize(10),
        borderRadius: scaleSize(8), marginBottom: scaleSize(4),
        backgroundColor: colors.surface2,
    },
    borneRowActive: { backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary + '33' },
    borneInfo: { flex: 1 },
    borneQtyInput: {
        width: scaleSize(70), backgroundColor: colors.inputBg, borderRadius: scaleSize(6), borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(4),
        fontSize: scaleFont(12), color: colors.text, textAlign: 'center',
    },

    /* Chips (for credit client selection) */
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5), marginBottom: scaleSize(8) },
    chip: {
        borderRadius: scaleSize(8), borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(7),
        backgroundColor: colors.surface2,
    },
    chipSel: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipTxt: { fontSize: scaleFont(12), fontWeight: '600', color: colors.text },

    /* Credits */
    creditCard: {
        backgroundColor: colors.surface2, borderRadius: scaleSize(12),
        padding: scaleSize(12), marginBottom: scaleSize(8),
        borderWidth: 1, borderColor: colors.border,
    },
    creditHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(8) },

    /* Divider */
    divider: { height: 1, backgroundColor: colors.border, marginVertical: scaleSize(10) },

    /* File row */
    fileRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6), paddingVertical: scaleSize(6), paddingHorizontal: scaleSize(8), backgroundColor: colors.card, borderRadius: scaleSize(8), marginBottom: scaleSize(4), borderWidth: 1, borderColor: colors.border },

    /* Buttons */
    addBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: scaleSize(6),
        paddingVertical: scaleSize(10), borderRadius: scaleSize(10),
        borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary + '66',
        marginTop: scaleSize(8),
    },
    addSmallBtn: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6), paddingVertical: scaleSize(8) },

    /* Summary */
    summarySection: { marginBottom: scaleSize(10) },
    summarySectionTitle: { fontSize: scaleFont(13), fontWeight: '700', color: colors.textSecondary, marginBottom: scaleSize(4) },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: scaleSize(4) },
    summaryLabel: { fontSize: scaleFont(13), color: colors.text, flex: 1 },
    summaryValue: { fontSize: scaleFont(13), color: colors.text, fontWeight: '600' },
    totalLabel: { fontSize: scaleFont(15), fontWeight: '800', color: colors.text },
    totalValue: { fontSize: scaleFont(15), fontWeight: '800', color: colors.text },

    /* Navigation */
    navRow: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
        backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border,
    },
    navBtnBack: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(4),
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
        borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.primary,
    },
    navBtnNext: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(6),
        paddingHorizontal: scaleSize(20), paddingVertical: scaleSize(12),
        borderRadius: scaleSize(10), backgroundColor: colors.primary,
    },
    navBtnNextTxt: { color: '#fff', fontSize: scaleFont(14), fontWeight: '700' },
});

export default SaleFormScreen;
