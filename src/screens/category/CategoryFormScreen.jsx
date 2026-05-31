import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    SafeAreaView, ScrollView, ActivityIndicator, Alert,
    Switch, Image, Modal, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import Header from '../../components/Header';
import { createCategory, updateCategory, getCategoryById } from '../../services/categorieService';
import { useAppTheme } from '../../theme/theme';
import { BASE_URL } from '../../constants';

const { width: SW } = Dimensions.get('window');

const CategoryFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();

    const { categoryId, mode = 'create' } = route.params || {};
    const isEdit     = mode === 'edit';
    const isViewMode = mode === 'view';

    const [form, setForm] = useState({
        name:         '',
        active:       true,
        image:        null,   // { uri, name, type, isFromServer? }
        remove_image: false,
    });
    const [loading,    setLoading]    = useState(!!categoryId);
    const [submitting, setSubmitting] = useState(false);
    const [errors,     setErrors]     = useState({});
    const [modalVisible, setModalVisible] = useState(false);

    /* ── Load existing ── */
    useEffect(() => {
        if (!categoryId) return;
        (async () => {
            try {
                const data = await getCategoryById(categoryId, navigation);
                setForm({
                    name:   data.name   || '',
                    active: data.active !== false,
                    image:  data.image
                        ? { uri: `${BASE_URL}${data.image.startsWith('/') ? '' : '/'}${data.image}`, name: data.image.split('/').pop(), type: 'image/jpeg', isFromServer: true }
                        : null,
                    remove_image: false,
                });
            } catch (e) {
                Alert.alert('Erreur', e.message);
                navigation.goBack();
            } finally {
                setLoading(false);
            }
        })();
    }, [categoryId]);

    /* ── Field helpers ── */
    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    /* ── Image picker ── */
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
                    uri:  asset.uri,
                    name: asset.fileName || `image_${Date.now()}.jpg`,
                    type: asset.mimeType || 'image/jpeg',
                });
                setField('remove_image', false);
            }
        } catch (e) { Alert.alert('Erreur', "Impossible d'accéder à la source d'image"); }
    };

    const removeImage = () => {
        setForm(p => ({ ...p, image: null, remove_image: !!p.image?.isFromServer }));
    };

    /* ── Validation ── */
    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom de la catégorie est requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    /* ── Submit ── */
    const handleSubmit = async () => {
        if (isViewMode || !validate()) return;
        setSubmitting(true);
        try {
            if (isEdit) await updateCategory(categoryId, form, navigation);
            else        await createCategory(form, navigation);
            route.params?.onGoBack?.();
            navigation.goBack();
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally     { setSubmitting(false); }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (loading) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="Chargement..." />
                <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
            </SafeAreaView>
        );
    }

    const title = isViewMode ? 'Détails catégorie' : isEdit ? 'Modifier catégorie' : 'Nouvelle catégorie';

    return (
        <SafeAreaView style={s.container}>
            <Header title={title} />

            <ScrollView
                style={s.scroll}
                contentContainerStyle={s.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={s.card}>

                    {/* ── Nom ── */}
                    <View style={s.fieldGroup}>
                        <Text style={s.label}>Nom *</Text>
                        <View style={[s.inputRow, errors.name && s.inputErr]}>
                            <View style={s.inputIcon}>
                                <Ionicons name="pricetag-outline" size={scaleSize(17)}
                                    color={errors.name ? colors.danger : colors.primary} />
                            </View>
                            <TextInput
                                style={[s.input, { color: isViewMode ? colors.textMuted : colors.text }]}
                                placeholder="Ex: Électronique"
                                placeholderTextColor={colors.textMuted}
                                value={form.name}
                                onChangeText={v => setField('name', v)}
                                editable={!isViewMode}
                            />
                        </View>
                        {errors.name ? (
                            <View style={s.errRow}>
                                <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                <Text style={s.errTxt}>{errors.name}</Text>
                            </View>
                        ) : null}
                    </View>

                    {/* ── Image ── */}
                    <View style={s.fieldGroup}>
                        <Text style={s.label}>Image (Optionnel)</Text>
                        {form.image ? (
                            <View style={s.imagePreviewWrap}>
                                <Image source={{ uri: form.image.uri }} style={s.imagePreview} resizeMode="cover" />
                                {!isViewMode && (
                                    <TouchableOpacity style={s.imageRemoveBtn} onPress={removeImage}>
                                        <Ionicons name="close-circle" size={scaleSize(22)} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : (
                            !isViewMode && (
                                <TouchableOpacity
                                    style={[s.imagePicker, { borderColor: colors.border }]}
                                    onPress={() => setModalVisible(true)}
                                >
                                    <View style={[s.imagePickerIcon, { backgroundColor: colors.primarySoft }]}>
                                        <Ionicons name="image-outline" size={scaleSize(22)} color={colors.primary} />
                                    </View>
                                    <Text style={[s.imagePickerTxt, { color: colors.textMuted }]}>
                                        Ajouter une image
                                    </Text>
                                </TouchableOpacity>
                            )
                        )}
                        {isViewMode && !form.image && (
                            <Text style={[s.input, { color: colors.textMuted, paddingVertical: scaleSize(14) }]}>
                                Aucune image
                            </Text>
                        )}
                    </View>

                    {/* ── Statut ── */}
                    <View style={s.switchRow}>
                        <View style={s.switchLeft}>
                            <View style={s.inputIcon}>
                                <Ionicons name="power-outline" size={scaleSize(17)} color={colors.primary} />
                            </View>
                            <Text style={[s.label, { marginBottom: 0 }]}>Statut actif</Text>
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

                </View>

                {/* ── Submit ── */}
                {!isViewMode && (
                    <TouchableOpacity
                        style={[s.btn, { backgroundColor: colors.primary }, submitting && { opacity: 0.7 }]}
                        onPress={handleSubmit}
                        disabled={submitting}
                        activeOpacity={0.85}
                    >
                        {submitting ? <ActivityIndicator color="#fff" /> : (
                            <View style={s.btnRow}>
                                <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                                <Text style={s.btnTxt}>{isEdit ? 'Enregistrer les modifications' : 'Créer la catégorie'}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                )}
            </ScrollView>

            {/* ── Image source modal ── */}
            <Modal transparent animationType="slide" visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
                <View style={s.modalOverlay}>
                    <View style={[s.modalCard, { backgroundColor: colors.card }]}>
                        <TouchableOpacity style={s.modalClose} onPress={() => setModalVisible(false)}>
                            <Ionicons name="close" size={scaleSize(22)} color={colors.text} />
                        </TouchableOpacity>
                        <Text style={[s.modalTitle, { color: colors.text }]}>Sélectionner une source</Text>
                        <View style={s.modalOptions}>
                            {[
                                { label: 'Caméra',  icon: 'camera-outline',  src: 'camera'   },
                                { label: 'Galerie', icon: 'image-outline',   src: 'gallery'  },
                            ].map(opt => (
                                <TouchableOpacity key={opt.src} style={s.modalOption} onPress={() => pickImage(opt.src)}>
                                    <View style={[s.modalOptionIcon, { backgroundColor: colors.primarySoft }]}>
                                        <Ionicons name={opt.icon} size={scaleSize(24)} color={colors.primary} />
                                    </View>
                                    <Text style={[s.modalOptionTxt, { color: colors.text }]}>{opt.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => {
    const PAD = scaleSize(isTablet ? 32 : 16);
    return StyleSheet.create({
        container:    { flex: 1, backgroundColor: colors.background },
        scroll:       { flex: 1 },
        scrollContent:{ padding: PAD, paddingBottom: scaleSize(40) },
        loader:       { flex: 1, justifyContent: 'center', alignItems: 'center' },

        card: {
            backgroundColor: colors.card,
            borderRadius: scaleSize(16),
            borderWidth: 1, borderColor: colors.border,
            padding: scaleSize(18),
            marginBottom: scaleSize(16),
            elevation: 1,
        },

        fieldGroup:    { marginBottom: scaleSize(14) },
        label:         { fontSize: scaleFont(13), fontWeight: '600', color: colors.textSecondary, marginBottom: scaleSize(7) },
        inputRow: {
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.inputBg,
            borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border,
            overflow: 'hidden',
        },
        inputErr:  { borderColor: colors.danger },
        inputIcon: {
            width: scaleSize(46), height: scaleSize(50),
            justifyContent: 'center', alignItems: 'center',
            borderRightWidth: 1, borderRightColor: colors.border,
            backgroundColor: colors.primarySoft,
        },
        input:  { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
        errRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4) },
        errTxt: { fontSize: scaleFont(12), color: colors.danger, flex: 1 },

        /* Image picker */
        imagePicker: {
            flexDirection: 'row', alignItems: 'center', gap: scaleSize(12),
            borderWidth: 1, borderStyle: 'dashed', borderRadius: scaleSize(12),
            padding: scaleSize(14),
        },
        imagePickerIcon: {
            width: scaleSize(40), height: scaleSize(40), borderRadius: scaleSize(10),
            justifyContent: 'center', alignItems: 'center',
        },
        imagePickerTxt: { fontSize: scaleFont(14) },
        imagePreviewWrap: { borderRadius: scaleSize(12), overflow: 'hidden', position: 'relative' },
        imagePreview:     { width: '100%', height: scaleSize(180), borderRadius: scaleSize(12) },
        imageRemoveBtn:   { position: 'absolute', top: scaleSize(8), right: scaleSize(8) },

        /* Switch row */
        switchRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: scaleSize(4) },
        switchLeft:  { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) },
        statusBadge: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(5), borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(5) },
        statusDot:   { width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },
        statusTxt:   { fontSize: scaleFont(13), fontWeight: '600' },

        /* Modal */
        modalOverlay:    { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
        modalCard:       { borderTopLeftRadius: scaleSize(20), borderTopRightRadius: scaleSize(20), padding: scaleSize(20), paddingBottom: scaleSize(34) },
        modalClose:      { alignSelf: 'flex-end', padding: scaleSize(6) },
        modalTitle:      { fontSize: scaleFont(16), fontWeight: '700', textAlign: 'center', marginBottom: scaleSize(20) },
        modalOptions:    { flexDirection: 'row', justifyContent: 'space-around' },
        modalOption:     { alignItems: 'center', gap: scaleSize(10) },
        modalOptionIcon: { width: scaleSize(56), height: scaleSize(56), borderRadius: scaleSize(16), justifyContent: 'center', alignItems: 'center' },
        modalOptionTxt:  { fontSize: scaleFont(13), fontWeight: '600' },

        /* Button */
        btn:    { borderRadius: scaleSize(14), paddingVertical: scaleSize(16), alignItems: 'center', justifyContent: 'center' },
        btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
        btnTxt: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
    });
};

export default CategoryFormScreen;