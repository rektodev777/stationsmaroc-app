import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSkeleton from '../../components/FormSkeleton';
import { createRole, updateRole, getRole } from '../../services/roleService';
import { getPermissions } from '../../services/permissionService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';

const RoleFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { mode = 'create', id, roleData } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [selectedPermissions, setSelectedPermissions] = useState([]);
    const [allPermissions, setAllPermissions] = useState([]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(!!id);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const perms = await getPermissions();
                setAllPermissions(Array.isArray(perms) ? perms : []);
            } catch (_) {}
        })();
    }, []);

    useEffect(() => {
        const init = async () => {
            if (!id) return;
            setLoading(true);
            try {
                if (roleData && (isView || isEdit)) {
                    setName(roleData.name || '');
                    setDescription(roleData.description || '');
                    if (Array.isArray(roleData.permissions)) {
                        setSelectedPermissions(roleData.permissions.map(p => p.id || p));
                    }
                } else {
                    const result = await getRole(id);
                    if (result) {
                        setName(result.name || '');
                        setDescription(result.description || '');
                        if (Array.isArray(result.permissions)) {
                            setSelectedPermissions(result.permissions.map(p => p.id || p));
                        }
                    } else {
                        Alert.alert('Erreur', 'Rôle introuvable');
                    }
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [id, roleData, isView, isEdit]);

    const togglePermission = (permId) => {
        if (isView) return;
        setSelectedPermissions(prev =>
            prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
        );
    };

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
            const payload = {
                name: name.trim(),
                description: description.trim() || undefined,
                permissions: selectedPermissions,
            };

            let result;
            if (isEdit || id) {
                result = await updateRole(id, payload);
            } else {
                result = await createRole(payload);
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

    const styles = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (loading) return (
        <SafeAreaView style={styles.container}>
            <Header title="Chargement..." showBackButton />
            <FormSkeleton />
        </SafeAreaView>
    );

    const title = isView ? 'Détail rôle' : isEdit ? 'Modifier rôle' : 'Nouveau rôle';

    return (
        <SafeAreaView style={styles.container}>
            <Header title={title} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="shield-outline">
                        <FormLabel label="Nom *" error={errors.name} />
                        <View style={[styles.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="text-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[styles.input, { color: colors.text }]}
                                value={name}
                                onChangeText={v => { setName(v); if (errors.name) setErrors(p => ({ ...p, name: null })); }}
                                placeholder="Nom du rôle"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>

                        <FormLabel label="Description" />
                        <View style={[styles.inputRow, { alignItems: 'flex-start', paddingVertical: scaleSize(10) }, isView && { backgroundColor: colors.surface2 }]}>
                            <TextInput
                                style={[styles.input, { color: colors.text, minHeight: scaleSize(70), textAlignVertical: 'top' }]}
                                value={description}
                                onChangeText={setDescription}
                                placeholder="Description optionnelle du rôle"
                                placeholderTextColor={colors.textMuted}
                                multiline
                                editable={!isView}
                            />
                        </View>
                    </FormSection>

                    <FormSection title="PERMISSIONS" icon="shield-check-outline">
                        {allPermissions.length === 0 ? (
                            <Text style={[styles.emptyPerms, { color: colors.textMuted }]}>Aucune permission disponible</Text>
                        ) : (
                            <View style={styles.permsGrid}>
                                {allPermissions.map(perm => {
                                    const active = selectedPermissions.includes(perm.id);
                                    return (
                                        <TouchableOpacity
                                            key={perm.id}
                                            style={[
                                                styles.permChip,
                                                { borderColor: active ? colors.primary : colors.border },
                                                active && { backgroundColor: colors.primary },
                                            ]}
                                            onPress={() => togglePermission(perm.id)}
                                            disabled={isView}
                                        >
                                            <Ionicons
                                                name={active ? 'checkmark-circle' : 'circle-outline'}
                                                size={scaleSize(14)}
                                                color={active ? '#fff' : colors.textMuted}
                                            />
                                            <Text style={[
                                                styles.permChipText,
                                                { color: active ? '#fff' : colors.text },
                                            ]}>{perm.name || perm.display_name || perm.id}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                        {!isView && (
                            <Text style={[styles.permCount, { color: colors.textMuted }]}>
                                {selectedPermissions.length} / {allPermissions.length} sélectionnée{selectedPermissions.length > 1 ? 's' : ''}
                            </Text>
                        )}
                    </FormSection>

                    {!isView && (
                        <TouchableOpacity
                            style={[styles.submitBtn, { backgroundColor: colors.primary }, submitting && { opacity: 0.75 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                    <Ionicons name={isEdit ? 'save-outline' : 'checkmark-circle-outline'} size={scaleSize(20)} color="#fff" />
                                    <Text style={styles.submitText}>{isEdit ? 'Enregistrer' : 'Créer le rôle'}</Text>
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
    container: { flex: 1, backgroundColor: colors.background },
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    input: { flex: 1, fontSize: scaleFont(14) },
    permsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8) },
    permChip: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(6),
        borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(9),
    },
    permChipText: { fontSize: scaleFont(13), fontWeight: '600' },
    permCount: { fontSize: scaleFont(12), marginTop: scaleSize(10), textAlign: 'center' },
    emptyPerms: { fontSize: scaleFont(13), textAlign: 'center', paddingVertical: scaleSize(10) },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default RoleFormScreen;
