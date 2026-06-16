import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPermission, createPermission, updatePermission } from '../../services/permissionService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton'
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';

const PermissionFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { id, mode = 'create', permissionData } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [name,         setName]         = useState('');
    const [description,  setDescription]  = useState('');
    const [errors,       setErrors]       = useState({});
    const [loading,      setLoading]      = useState(true);
    const [submitting,   setSubmitting]   = useState(false);

    useEffect(() => {
        const init = async () => {
            setLoading(true);
            try {
                if (permissionData && (mode === 'view' || mode === 'edit')) {
                    setName(permissionData.name || '');
                    setDescription(permissionData.description || '');
                } else if (id) {
                    const data = await getPermission(id);
                    setName(data.name || '');
                    setDescription(data.description || '');
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [id, permissionData, mode]);

    const validate = () => {
        const e = {};
        if (!name || !name.trim()) e.name = 'Nom requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = { name: name.trim(), description: description.trim() || undefined };
            if (isEdit || id) {
                await updatePermission(id, payload);
            } else {
                await createPermission(payload);
            }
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

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? 'Détail permission' : isEdit ? 'Modifier permission' : 'Nouvelle permission'}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="shield-outline">
                        <FormLabel label="Nom *" error={errors.name} />
                        {isView ? (
                            <ReadOnlyField icon="shield-outline" value={name} />
                        ) : (
                            <>
                                <View style={[s.inputRow, errors.name && s.inputErr]}>
                                    <View style={s.inputIcon}>
                                        <Ionicons name="shield-outline" size={scaleSize(17)}
                                            color={errors.name ? colors.danger : colors.primary} />
                                    </View>
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        value={name}
                                        onChangeText={v => { setName(v); if (errors.name) setErrors(p => ({ ...p, name: null })); }}
                                        placeholder="Ex: products.create"
                                        placeholderTextColor={colors.textMuted}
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

                        <FormLabel label="Description" />
                        {isView ? (
                            <ReadOnlyField icon="document-text-outline" value={description || 'Aucune description'} />
                        ) : (
                            <View style={[s.inputRow, errors.description && s.inputErr]}>
                                <View style={s.inputIcon}>
                                    <Ionicons name="document-text-outline" size={scaleSize(17)} color={colors.primary} />
                                </View>
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={description}
                                    onChangeText={setDescription}
                                    placeholder="Description optionnelle"
                                    placeholderTextColor={colors.textMuted}
                                    multiline
                                />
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
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg,
        borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden', marginBottom: scaleSize(14),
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
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default PermissionFormScreen;
