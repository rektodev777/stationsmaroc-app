import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert, Image,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { getPartner, createPartner, updatePartner } from '../../services/partnerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';

const PartnersFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { partnerId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        name:    '',
        phone:   '',
        email:   '',
        address: '',
        website: '',
    });
    const [logo,          setLogo]          = useState(null);
    const [existingLogo,  setExistingLogo]  = useState(null);
    const [errors,        setErrors]        = useState({});
    const [loading,       setLoading]       = useState(true);
    const [submitting,    setSubmitting]    = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                if (partnerId) {
                    const p = await getPartner(partnerId);
                    setForm({
                        name:    p.name || '',
                        phone:   p.phone || '',
                        email:   p.email || '',
                        address: p.address || '',
                        website: p.website || '',
                    });
                    if (p.logo) setExistingLogo(p.logo);
                }
            } catch (e) {
                Alert.alert('Erreur', e.message || 'Impossible de charger le partenaire');
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [partnerId]);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    const pickLogo = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission', 'Autorisation d\'accès à la galerie requise');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
            setLogo(result.assets[0]);
            setExistingLogo(null);
        }
    };

    const removeLogo = () => {
        setLogo(null);
        setExistingLogo(null);
    };

    const validate = () => {
        const e = {};
        if (!form.name || !form.name.trim()) e.name = 'Nom requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = { ...form };
            if (logo) {
                payload.logo = {
                    uri: logo.uri,
                    name: logo.fileName || logo.uri.split('/').pop(),
                    type: logo.mimeType || 'image/jpeg',
                };
            } else if (isEdit && !existingLogo) {
                payload.logo = null;
            }

            if (isEdit) {
                await updatePartner(partnerId, payload);
            } else {
                await createPartner(payload);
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
            <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? 'Détail partenaire' : isEdit ? 'Modifier partenaire' : 'Nouveau partenaire'}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    {/* ── Logo ── */}
                    <SectionCard title="LOGO" icon="image-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        {existingLogo ? (
                            <View style={s.logoPreview}>
                                <Image source={{ uri: existingLogo }} style={s.logoImage} />
                                {!isView && (
                                    <TouchableOpacity style={s.removeLogoBtn} onPress={removeLogo}>
                                        <Ionicons name="close-circle" size={scaleSize(22)} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : logo ? (
                            <View style={s.logoPreview}>
                                <Image source={{ uri: logo.uri }} style={s.logoImage} />
                                {!isView && (
                                    <TouchableOpacity style={s.removeLogoBtn} onPress={removeLogo}>
                                        <Ionicons name="close-circle" size={scaleSize(22)} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : (
                            !isView && (
                                <TouchableOpacity style={[s.uploadBtn, { borderColor: colors.primary }]} onPress={pickLogo}>
                                    <Ionicons name="camera-outline" size={scaleSize(22)} color={colors.primary} />
                                    <Text style={[s.uploadBtnText, { color: colors.primary }]}>Ajouter un logo</Text>
                                </TouchableOpacity>
                            )
                        )}
                        {isView && !existingLogo && !logo && (
                            <Text style={[s.noLogoText, { color: colors.textMuted }]}>Aucun logo</Text>
                        )}
                    </SectionCard>

                    {/* ── Informations ── */}
                    <SectionCard title="INFORMATIONS" icon="information-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>

                        <FieldLabel label="Nom *" error={errors.name} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.name}
                                onChangeText={v => setField('name', v)}
                                placeholder="Nom du partenaire"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Téléphone" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="call-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.phone}
                                onChangeText={v => setField('phone', v)}
                                placeholder="+212 6XX XX XX XX"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="phone-pad"
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Email" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="mail-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.email}
                                onChangeText={v => setField('email', v)}
                                placeholder="email@exemple.com"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Adresse" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="location-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.address}
                                onChangeText={v => setField('address', v)}
                                placeholder="Adresse"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Site web" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="globe-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.website}
                                onChangeText={v => setField('website', v)}
                                placeholder="https://exemple.com"
                                placeholderTextColor={colors.textMuted}
                                autoCapitalize="none"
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer le partenaire'}</Text>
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
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    input:          { flex: 1, fontSize: scaleFont(14) },
    uploadBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderRadius: scaleSize(12), borderWidth: 1.5, borderStyle: 'dashed',
        paddingVertical: scaleSize(14), gap: scaleSize(8),
    },
    uploadBtnText:  { fontSize: scaleFont(14), fontWeight: '600' },
    logoPreview: {
        borderRadius: scaleSize(12), overflow: 'hidden',
        position: 'relative',
    },
    logoImage: {
        width: '100%', height: scaleSize(160),
        borderRadius: scaleSize(12), resizeMode: 'contain',
    },
    removeLogoBtn: {
        position: 'absolute', top: scaleSize(8), right: scaleSize(8),
        backgroundColor: colors.card, borderRadius: scaleSize(14),
    },
    noLogoText: { fontSize: scaleFont(13), textAlign: 'center', paddingVertical: scaleSize(10) },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default PartnersFormScreen;
