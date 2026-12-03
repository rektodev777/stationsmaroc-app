import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, Switch, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';
import ImagePickerModal from '../../components/ImagePickerModal';
import AuthenticatedImage from '../../components/AuthenticatedImage';
import { createCategory, updateCategory, getCategoryById } from '../../services/categorieService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import { getPartners } from '../../services/partnerService';
import FormSkeleton from '../../components/FormSkeleton';
import { BASE_URL } from '../../constants';

const CategoryFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const { categoryId, mode = 'create' } = route.params || {};
    const isEdit = mode === 'edit';
    const isViewMode = mode === 'view';

    const [form, setForm] = useState({
        name: '',
        partner_id: null,
        active: true,
        // image: undefined -> inchangée | objet {uri,name,type,isFromServer?} -> fichier | null -> supprimée
        image: undefined,
    });
    const [partners, setPartners] = useState([]);
    const [subCategories, setSubCategories] = useState([]);
    const [productsBySubCat, setProductsBySubCat] = useState({});
    const [expandedSubCat, setExpandedSubCat] = useState(null);
    const [loading, setLoading] = useState(!!categoryId);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [modalVisible, setModalVisible] = useState(false);
    const [showPartnerPicker, setShowPartnerPicker] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                if (hasPermission('all')) {
                    const p = await getPartners();
                    setPartners(p || []);
                }
            } catch (_) { }
        })();
    }, []);

    useEffect(() => {
        if (!categoryId) return;
        (async () => {
            try {
                const data = await getCategoryById(categoryId);
                const cat = data?.category || data;
                setSubCategories(data?.subCategories || []);
                setProductsBySubCat(data?.products || {});
                setForm({
                    name: cat.name || '',
                    partner_id: cat.partner_id || null,
                    active: cat.active === true || cat.active === 1,
                    image: cat.image
                        ? {
                            uri: `${BASE_URL}${cat.image.startsWith('/') ? '' : '/'}${cat.image}`,
                            name: cat.image.split('/').pop(),
                            type: 'image/jpeg',
                            isFromServer: true,
                        }
                        : undefined,
                });
            } catch (e) {
                Alert.alert('Erreur', e.message);
                navigation.goBack();
            } finally {
                setLoading(false);
            }
        })();
    }, [categoryId]);

    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    const pickImage = async (source) => {
        setModalVisible(false);
        try {
            let result;
            if (source === 'camera') {
                await ImagePicker.requestCameraPermissionsAsync();
                result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
            } else {
                await ImagePicker.requestMediaLibraryPermissionsAsync();
                result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
            }
            if (!result.canceled && result.assets?.[0]) {
                const asset = result.assets[0];
                setField('image', {
                    uri: asset.uri,
                    name: asset.fileName || `image_${Date.now()}.jpg`,
                    type: asset.mimeType || 'image/jpeg',
                });
            }
        } catch (e) {
            Alert.alert('Erreur', "Impossible d'accéder à la source d'image");
        }
    };

    const removeImage = () => {
        // null = suppression explicite (sera traduit en remove_image=1 si l'image venait du serveur)
        setField('image', form.image?.isFromServer ? null : undefined);
    };

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom de la catégorie est requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (isViewMode || !validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                name: form.name.trim(),
                active: form.active,
                partner_id: form.partner_id,
                // undefined -> inchangée, null -> supprimée, objet -> nouveau fichier
                image: form.image?.isFromServer
                    ? undefined
                    : form.image === null
                        ? null
                        : form.image,
            };

            if (isEdit) {
                await updateCategory(categoryId, payload);
            } else {
                await createCategory(payload);
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (loading) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="" />
                <FormSkeleton />
            </SafeAreaView>
        );
    }

    const title = isViewMode ? 'Détails catégorie' : isEdit ? 'Modifier catégorie' : 'Nouvelle catégorie';

    return (
        <SafeAreaView style={s.container}>
            <Header title={title} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="pricetag-outline">
                        {/* ── Nom ── */}
                        <FormLabel label="Nom *" error={errors.name} />
                        {isViewMode ? (
                            <ReadOnlyField icon="pricetag-outline" value={form.name} />
                        ) : (
                            <>
                                <View style={[s.inputRow, errors.name && s.inputErr]}>
                                    <View style={s.inputIcon}>
                                        <Ionicons name="pricetag-outline" size={scaleSize(17)}
                                            color={errors.name ? colors.danger : colors.primary} />
                                    </View>
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        placeholder="Ex: Électronique"
                                        placeholderTextColor={colors.textMuted}
                                        value={form.name}
                                        onChangeText={v => setField('name', v)}
                                    />
                                </View>
                                {errors.name ? (
                                    <View style={s.errRow}>
                                        <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                        <Text style={s.errTxt}>{errors.name}</Text>
                                    </View>
                                ) : null}
                            </>
                        )}

                        {hasPermission('all') && (
                            <>
                                <FormLabel label="Partenaire" />
                                {isViewMode ? (
                                    <ReadOnlyField icon="business-outline" value={
                                        partners.find(p => p.id === form.partner_id)?.name || '— Global —'
                                    } />
                                ) : (
                                    <>
                                        <TouchableOpacity
                                            style={[s.pickerBtn, { marginBottom: scaleSize(14) }]}
                                            onPress={() => setShowPartnerPicker(!showPartnerPicker)}
                                        >
                                            <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                            <Text style={[s.pickerBtnText, { color: form.partner_id ? colors.text : colors.textMuted }]}>
                                                {form.partner_id ? partners.find(p => p.id === form.partner_id)?.name : '— Global —'}
                                            </Text>
                                            <Ionicons name={showPartnerPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                        </TouchableOpacity>
                                        {showPartnerPicker && (
                                            <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                                <TouchableOpacity
                                                    style={[s.dropdownItem, !form.partner_id && { backgroundColor: colors.primary + '12' }]}
                                                    onPress={() => { setField('partner_id', null); setShowPartnerPicker(false); }}
                                                >
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) }}>
                                                        <View style={[s.radioOuter, !form.partner_id && { borderColor: colors.primary }]}>
                                                            {!form.partner_id && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                        </View>
                                                        <Text style={[s.dropdownText, { color: !form.partner_id ? colors.primary : colors.text }]}>— Global —</Text>
                                                    </View>
                                                </TouchableOpacity>
                                                {partners.map(p => (
                                                    <TouchableOpacity
                                                        key={p.id}
                                                        style={[s.dropdownItem, form.partner_id === p.id && { backgroundColor: colors.primary + '12' }]}
                                                        onPress={() => { setField('partner_id', p.id); setShowPartnerPicker(false); }}
                                                    >
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) }}>
                                                            <View style={[s.radioOuter, form.partner_id === p.id && { borderColor: colors.primary }]}>
                                                                {form.partner_id === p.id && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                            </View>
                                                            <Text style={[s.dropdownText, { color: form.partner_id === p.id ? colors.primary : colors.text }]}>{p.name}</Text>
                                                        </View>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        )}
                                    </>
                                )}
                            </>
                        )}

                        {/* ── Statut ── */}
                        <FormLabel label="Statut" />
                        <View style={s.switchRow}>
                            <View style={s.switchLeft}>
                                <View style={s.inputIcon}>
                                    <Ionicons name="power-outline" size={scaleSize(17)} color={colors.primary} />
                                </View>
                                <Text style={{ fontSize: scaleFont(14), color: colors.text }}>Actif</Text>
                            </View>
                            {isViewMode ? (
                                <View style={[
                                    s.statusBadge,
                                    { backgroundColor: form.active ? colors.successSoft ?? '#e6f9f0' : colors.dangerSoft },
                                ]}>
                                    <View style={[s.statusDot, { backgroundColor: form.active ? colors.success : colors.danger }]} />
                                    <Text style={[s.statusTxt, { color: form.active ? colors.success : colors.danger }]}>
                                        {form.active ? 'Actif' : 'Inactif'}
                                    </Text>
                                </View>
                            ) : (
                                <Switch
                                    value={form.active}
                                    onValueChange={v => setField('active', v)}
                                    trackColor={{ false: colors.border, true: colors.primary + '66' }}
                                    thumbColor={form.active ? colors.primary : colors.textMuted}
                                />
                            )}
                        </View>
                    </FormSection>

                    {/* ── Image ── */}
                    <FormSection title="IMAGE" icon="image-outline">
                        {form.image ? (
                            <View style={s.attachPreview}>
                                <AuthenticatedImage source={{ uri: form.image.uri }} style={s.attachImage} resizeMode="cover" />
                                {!isViewMode && (
                                    <TouchableOpacity style={s.removeAttachBtn} onPress={removeImage}>
                                        <Ionicons name="close-circle" size={scaleSize(22)} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : (
                            !isViewMode && (
                                <TouchableOpacity
                                    style={[s.attachBtn, { borderColor: colors.primary }]}
                                    onPress={() => setModalVisible(true)}
                                >
                                    <Ionicons name="camera-outline" size={scaleSize(22)} color={colors.primary} />
                                    <Text style={[s.attachBtnText, { color: colors.primary }]}>Ajouter une image</Text>
                                </TouchableOpacity>
                            )
                        )}
                        {isViewMode && !form.image && (
                            <ReadOnlyField icon="image-outline" value="Aucune image" />
                        )}
                    </FormSection>

                    {isViewMode && subCategories.length > 0 && (
                        <FormSection title="SOUS-CATÉGORIES LIÉES" icon="layers-outline">
                            <View style={s.subCatList}>
                                {subCategories.map(sc => {
                                    const isExpanded = expandedSubCat === sc.id;
                                    const scProducts = productsBySubCat[sc.id] || [];
                                    return (
                                        <TouchableOpacity
                                            key={sc.id}
                                            activeOpacity={0.7}
                                            onPress={() => setExpandedSubCat(isExpanded ? null : sc.id)}
                                        >
                                            <View style={[s.subCatItem, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                                                <View style={s.subCatLeft}>
                                                    <View style={[s.subCatDot, { backgroundColor: colors.primary + '25' }]}>
                                                        <Ionicons name="layers-outline" size={scaleSize(14)} color={colors.primary} />
                                                    </View>
                                                    <View>
                                                        <Text style={[s.subCatName, { color: colors.text }]}>{sc.name}</Text>
                                                        <Text style={[s.subCatStatus, { color: sc.active !== false ? colors.success : colors.danger }]}>
                                                            {sc.active !== false ? 'Actif' : 'Inactif'}
                                                        </Text>
                                                    </View>
                                                </View>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                                    {scProducts.length > 0 && (
                                                        <View style={[s.subCatBadge, { backgroundColor: colors.primarySoft }]}>
                                                            <Text style={{ fontSize: scaleFont(11), fontWeight: '600', color: colors.primary }}>
                                                                {scProducts.length}
                                                            </Text>
                                                        </View>
                                                    )}
                                                    <Ionicons
                                                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                                        size={scaleSize(16)}
                                                        color={colors.textMuted}
                                                    />
                                                </View>
                                            </View>
                                            {isExpanded && scProducts.length > 0 && (
                                                <View style={[s.productsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                                    {scProducts.map(prod => (
                                                        <View key={prod.id} style={s.productRow}>
                                                            <View style={s.productLeft}>
                                                                {prod.image ? (
                                                                    <AuthenticatedImage source={{ uri: `${BASE_URL}${prod.image.startsWith('/') ? '' : '/'}${prod.image}` }} style={s.productImg} resizeMode="cover" />
                                                                ) : (
                                                                    <View style={[s.productImgPlaceholder, { backgroundColor: colors.primarySoft }]}>
                                                                        <Ionicons name="cube-outline" size={scaleSize(14)} color={colors.primary} />
                                                                    </View>
                                                                )}
                                                                <View style={{ flex: 1 }}>
                                                                    <Text style={[s.productName, { color: colors.text }]} numberOfLines={1}>{prod.name}</Text>
                                                                    <Text style={[s.productPrice, { color: colors.textMuted }]}>
                                                                        {prod.sale_price ? `${Number(prod.sale_price).toFixed(2)} MAD` : '-'}
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                            <View style={[s.statusDotSm, { backgroundColor: prod.active ? colors.success : colors.danger }]} />
                                                        </View>
                                                    ))}
                                                </View>
                                            )}
                                            {isExpanded && scProducts.length === 0 && (
                                                <View style={[s.productsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                                    <Text style={{ fontSize: scaleFont(13), color: colors.textMuted, textAlign: 'center', paddingVertical: scaleSize(8) }}>
                                                        Aucun produit
                                                    </Text>
                                                </View>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </FormSection>
                    )}

                    {!isViewMode && (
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer la catégorie'}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
            <ImagePickerModal visible={modalVisible} onClose={() => setModalVisible(false)} onSelect={pickImage} />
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
    attachBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderRadius: scaleSize(12), borderWidth: 1.5, borderStyle: 'dashed',
        paddingVertical: scaleSize(14), gap: scaleSize(8),
    },
    attachBtnText: { fontSize: scaleFont(14), fontWeight: '600' },
    attachPreview: { borderRadius: scaleSize(12), overflow: 'hidden', position: 'relative' },
    attachImage: { width: '100%', height: scaleSize(180), borderRadius: scaleSize(12) },
    removeAttachBtn: {
        position: 'absolute', top: scaleSize(8), right: scaleSize(8),
        backgroundColor: colors.card, borderRadius: scaleSize(14),
    },
    switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: scaleSize(4), marginBottom: scaleSize(14) },
    switchLeft: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(5), borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(5) },
    statusDot: { width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },
    statusTxt: { fontSize: scaleFont(13), fontWeight: '600' },
    subCatList: { gap: scaleSize(8) },
    subCatItem: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderRadius: scaleSize(10), borderWidth: 1,
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(10),
    },
    subCatLeft: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), flex: 1 },
    subCatDot: { width: scaleSize(28), height: scaleSize(28), borderRadius: scaleSize(8), justifyContent: 'center', alignItems: 'center' },
    subCatName: { fontSize: scaleFont(14), fontWeight: '600' },
    subCatStatus: { fontSize: scaleFont(11), marginTop: scaleSize(1) },
    subCatBadge: { borderRadius: scaleSize(6), paddingHorizontal: scaleSize(6), paddingVertical: scaleSize(4) },
    productsContainer: {
        borderRadius: scaleSize(10), borderWidth: 1, marginTop: scaleSize(4),
        marginBottom: scaleSize(8), paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(6),
    },
    productRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: scaleSize(6) },
    productLeft: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8), flex: 1 },
    productImg: { width: scaleSize(32), height: scaleSize(32), borderRadius: scaleSize(6) },
    productImgPlaceholder: { width: scaleSize(32), height: scaleSize(32), borderRadius: scaleSize(6), justifyContent: 'center', alignItems: 'center' },
    productName: { fontSize: scaleFont(13), fontWeight: '600' },
    productPrice: { fontSize: scaleFont(11), marginTop: scaleSize(1) },
    statusDotSm: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3) },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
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
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default CategoryFormScreen;