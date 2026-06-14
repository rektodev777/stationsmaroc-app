import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getSubCategoryById, createSubCategory, updateSubCategory } from '../../services/subCategoryService';
import { getCategories } from '../../services/categorieService';
import { getPartners } from '../../services/partnerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import FormSkeleton from '../../components/FormSkeleton'
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';

const SubCategoryFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { id, mode = 'create', subCategoryData } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [name,          setName]          = useState('');
    const [active,        setActive]        = useState(true);
    const [categoryId,    setCategoryId]    = useState(route.params?.categoryId || subCategoryData?.category_id || '');
    const [categories,    setCategories]    = useState([]);
    const [errors,        setErrors]        = useState({});
    const [loading,       setLoading]       = useState(false);
    const [submitting,    setSubmitting]    = useState(false);

    const [partners,          setPartners]          = useState([]);
    const [partnerId,         setPartnerId]         = useState(subCategoryData?.partner_id || '');
    const [showPartnerPicker, setShowPartnerPicker] = useState(false);

    const canViewAll = hasPermission('all');

    useEffect(() => {
        (async () => {
            try {
                const cats = await getCategories();
                setCategories(Array.isArray(cats) ? cats : []);
            } catch (_) {}
        })();
    }, []);

    useEffect(() => {
        if (!canViewAll) return;
        (async () => {
            try {
                const p = await getPartners();
                setPartners(Array.isArray(p) ? p : []);
            } catch (_) {}
        })();
    }, [canViewAll]);

    const filteredCategories = canViewAll && partnerId
        ? categories.filter(c => c.partner_id === partnerId)
        : categories;

    useEffect(() => {
        const init = async () => {
            if (!id) return;
            setLoading(true);
            try {
                if (subCategoryData && (mode === 'view' || mode === 'edit')) {
                    setName(subCategoryData.name || '');
                    setCategoryId(subCategoryData.category_id || '');
                    setActive(subCategoryData.active !== undefined ? subCategoryData.active : true);
                } else {
                    const result = await getSubCategoryById(id);
                    if (result.success) {
                        const p = result.data?.subCategory || result.data;
                        setName(p.name || '');
                        setCategoryId(p.category_id || '');
                        setActive(p.active !== undefined ? p.active : true);
                    } else {
                        Alert.alert('Erreur', result.message || 'Sous-catégorie introuvable');
                    }
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [id, subCategoryData, mode]);

    const validate = () => {
        const e = {};
        if (!name || !name.trim()) e.name = 'Nom requis';
        if (!categoryId) e.category = 'Catégorie parente requise';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('name', name.trim());
            formData.append('category_id', categoryId);
            formData.append('active', active ? '1' : '0');
            if (partnerId) formData.append('partner_id', partnerId);

            let result;
            if (isEdit || id) {
                result = await updateSubCategory(id, formData);
            } else {
                result = await createSubCategory(formData);
            }

            if (result && result.success === false) {
                Alert.alert('Erreur', result.message || 'Une erreur est survenue');
                return;
            }

            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message || 'Une erreur est survenue');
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

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? 'Détail sous-catégorie' : isEdit ? 'Modifier sous-catégorie' : 'Nouvelle sous-catégorie'}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    <FormSection title="INFORMATIONS" icon="layers-outline">

                        <FormLabel label="Nom *" error={errors.name} />
                        {isView ? (
                            <ReadOnlyField icon="text-outline" value={name} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="text-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={name}
                                    onChangeText={v => { setName(v); if (errors.name) setErrors(p => ({ ...p, name: null })); }}
                                    placeholder="Nom de la sous-catégorie"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        {canViewAll && !isView && (
                            <>
                                <FormLabel label="Partenaire" error={errors.partner} />
                                <TouchableOpacity
                                    style={[s.pickerBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }, errors.partner && { borderColor: colors.danger }]}
                                    onPress={() => setShowPartnerPicker(!showPartnerPicker)}
                                >
                                    <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerBtnText, { color: partnerId ? colors.text : colors.textMuted, flex: 1 }]}>
                                        {partnerId
                                            ? partners.find(p => p.id === partnerId)?.name || 'Partenaire inconnu'
                                            : '— Global —'}
                                    </Text>
                                    <Ionicons name={showPartnerPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showPartnerPicker && (
                                    <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        <TouchableOpacity
                                            style={[s.dropdownItem, !partnerId && { backgroundColor: colors.primary + '12' }]}
                                            onPress={() => { setPartnerId(''); setShowPartnerPicker(false); setCategoryId(''); }}
                                        >
                                            <View style={s.radioRow}>
                                                <View style={[s.radio, !partnerId && s.radioSelected]}>
                                                    {!partnerId && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                </View>
                                                <Text style={[s.dropdownText, { color: !partnerId ? colors.primary : colors.text }]}>— Global —</Text>
                                            </View>
                                        </TouchableOpacity>
                                        {partners.map(p => (
                                            <TouchableOpacity
                                                key={p.id}
                                                style={[s.dropdownItem, partnerId === p.id && { backgroundColor: colors.primary + '12' }]}
                                                onPress={() => { setPartnerId(p.id); setShowPartnerPicker(false); setCategoryId(''); }}
                                            >
                                                <View style={s.radioRow}>
                                                    <View style={[s.radio, partnerId === p.id && s.radioSelected]}>
                                                        {partnerId === p.id && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                    </View>
                                                    <Text style={[s.dropdownText, { color: partnerId === p.id ? colors.primary : colors.text }]}>{p.name}</Text>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        <FormLabel label="Catégorie parente *" error={errors.category} />
                        {isView ? (
                            <ReadOnlyField icon="pricetag-outline" value={categories.find(c => c.id === categoryId)?.name || 'Non définie'} />
                        ) : (
                            <View style={s.categoryRow}>
                                {(filteredCategories.length > 0 ? filteredCategories : categories).map(cat => {
                                    const active = cat.id === categoryId;
                                    return (
                                        <TouchableOpacity
                                            key={cat.id}
                                            style={[
                                                s.categoryChip,
                                                { borderColor: active ? colors.primary : colors.border },
                                                active && { backgroundColor: colors.primary },
                                            ]}
                                            onPress={() => { setCategoryId(cat.id); if (errors.category) setErrors(p => ({ ...p, category: null })); }}
                                        >
                                            <Text style={[
                                                s.categoryChipText,
                                                { color: active ? '#fff' : colors.text },
                                            ]}>
                                                {cat.name}
                                                {canViewAll && cat.partner && (
                                                    <Text style={{ fontSize: scaleFont(10), opacity: 0.7 }}> ({cat.partner.name})</Text>
                                                )}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}

                        <FormLabel label="Actif" />
                        <View style={s.switchRow}>
                            {isView ? (
                                <View style={[s.statusBadge, { backgroundColor: active ? colors.successSoft : colors.dangerSoft }]}>
                                    <View style={[s.statusDot, { backgroundColor: active ? colors.success : colors.danger }]} />
                                    <Text style={[s.statusTxt, { color: active ? colors.success : colors.danger }]}>
                                        {active ? 'Activée' : 'Désactivée'}
                                    </Text>
                                </View>
                            ) : (
                                <>
                                    <Text style={[s.switchLabel, { color: colors.text }]}>
                                        {active ? 'Activée' : 'Désactivée'}
                                    </Text>
                                    <Switch
                                        value={active}
                                        onValueChange={setActive}
                                        trackColor={{ false: colors.border, true: colors.primary + '60' }}
                                        thumbColor={active ? colors.primary : colors.textMuted}
                                    />
                                </>
                            )}
                        </View>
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer' : 'Créer'}</Text>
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
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    input:          { flex: 1, fontSize: scaleFont(14) },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: scaleSize(12), borderWidth: 1,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    pickerBtnText: { fontSize: scaleFont(14) },
    dropdown: {
        borderRadius: scaleSize(12), borderWidth: 1,
        marginBottom: scaleSize(14), overflow: 'hidden',
    },
    dropdownItem: {
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    dropdownText: { fontSize: scaleFont(14) },
    radioRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) },
    radio: {
        width: scaleSize(20), height: scaleSize(20), borderRadius: scaleSize(10),
        borderWidth: 2, borderColor: '#ccc',
        justifyContent: 'center', alignItems: 'center',
    },
    radioSelected: { borderColor: colors.primary },
    radioInner: {
        width: scaleSize(10), height: scaleSize(10), borderRadius: scaleSize(5),
    },
    categoryRow: {
        flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8),
        marginBottom: scaleSize(14),
    },
    categoryChip: {
        borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
    },
    categoryChipText: { fontSize: scaleFont(13), fontWeight: '600' },
    switchRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
        marginBottom: scaleSize(14),
    },
    switchLabel:    { fontSize: scaleFont(14), fontWeight: '500' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(5), borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(5) },
    statusDot:   { width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },
    statusTxt:   { fontSize: scaleFont(13), fontWeight: '600' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default SubCategoryFormScreen;
