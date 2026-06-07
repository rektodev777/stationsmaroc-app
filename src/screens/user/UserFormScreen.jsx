import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import { createUser, updateUser } from '../../services/userService';
import { apiClient } from '../../services/authService';
import { ROLES } from '../../constants';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const UserFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors } = useAppTheme();

    const existing = route.params?.user || null;
    const isEdit = !!existing;
    const existingRoles = existing?.roles
        ? (Array.isArray(existing.roles)
            ? existing.roles.map(r => typeof r === 'object' ? r.name : r)
            : [existing.roles].map(r => typeof r === 'object' ? r.name : r))
        : [];

    const [availableRoles, setAvailableRoles] = useState(Object.values(ROLES));
    const [form, setForm] = useState({
        name: existing?.name || '',
        email: existing?.email || '',
        password: '',
        role: existingRoles,
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [showPass, setShowPass] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const res = await apiClient.get('/roles');
                if (res.data?.success && Array.isArray(res.data.data)) {
                    setAvailableRoles(res.data.data.map(r => r.name));
                }
            } catch {
                // fallback silencieux au hardcodé ROLES
            }
        })();
    }, []);

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom est requis';
        if (!form.email || !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email invalide';
        if (!isEdit && !form.password) e.password = 'Mot de passe requis';
        if (form.role.length === 0) e.role = 'Sélectionner au moins un rôle';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const toggleRole = (role) => {
        setForm(p => ({
            ...p,
            role: p.role.includes(role) ? p.role.filter(r => r !== role) : [...p.role, role]
        }));
        if (errors.role) setErrors(p => ({ ...p, role: null }));
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const payload = { ...form, password_confirmation: form.password };
            if (isEdit && !form.password) {
                delete payload.password;
                delete payload.password_confirmation;
            }
            if (isEdit) await updateUser(existing.id, payload, navigation);
            else await createUser(payload, navigation);
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message || 'Erreur inconnue');
        } finally {
            setLoading(false);
        }
    };

    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    const styles = makeStyles(colors, scaleSize, scaleFont);

    const FIELDS = [
        { label: 'Nom *', field: 'name', placeholder: 'Nom complet', icon: 'person-outline', kb: 'default' },
        { label: 'Email *', field: 'email', placeholder: 'email@example.com', icon: 'mail-outline', kb: 'email-address' },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <Header title={isEdit ? 'Modifier utilisateur' : 'Nouvel utilisateur'} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}>
                    <FormSection title="INFORMATIONS" icon="person-outline">
                        {FIELDS.map(({ label, field, placeholder, icon, kb }, idx) => (
                            <View key={field}>
                                <FormLabel label={label} error={errors[field]} />
                                <View style={[styles.inputRow, errors[field] && styles.inputError]}>
                                    <Ionicons name={icon} size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TextInput style={styles.input} placeholder={placeholder} placeholderTextColor={colors.textMuted}
                                        value={form[field]}
                                        onChangeText={v => setField(field, v)}
                                        keyboardType={kb}
                                        autoCapitalize={kb === 'email-address' ? 'none' : 'sentences'}
                                    />
                                </View>
                                {errors[field] ? <Text style={styles.errorText}>{errors[field]}</Text> : null}
                                {idx < FIELDS.length - 1 ? <View style={{ height: scaleSize(14) }} /> : null}
                            </View>
                        ))}

                        <View style={{ height: scaleSize(14) }} />

                        {/* Password */}
                        <FormLabel label={isEdit ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe *'} error={errors.password} />
                        <View style={[styles.inputRow, errors.password && styles.inputError]}>
                            <Ionicons name="lock-closed-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput style={styles.input} placeholder="••••••••" placeholderTextColor={colors.textMuted}
                                value={form.password} secureTextEntry={!showPass}
                                onChangeText={v => setField('password', v)} />
                            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={scaleSize(18)} color={colors.textMuted} />
                            </TouchableOpacity>
                        </View>
                        {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}

                        <View style={{ height: scaleSize(14) }} />

                        {/* Rôles */}
                        <FormLabel label="Rôle(s) *" error={errors.role} />
                        <View style={styles.rolesGrid}>
                            {availableRoles.map(role => {
                                const selected = form.role.includes(role);
                                return (
                                    <TouchableOpacity key={role}
                                        style={[styles.roleChip, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                        onPress={() => toggleRole(role)}
                                    >
                                        <Text style={[styles.roleChipText, selected && { color: '#fff' }]}>{role}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        {errors.role ? <Text style={styles.errorText}>{errors.role}</Text> : null}
                    </FormSection>

                    <TouchableOpacity
                        style={[styles.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                        onPress={handleSubmit} disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                                <Text style={styles.submitText}>{isEdit ? 'Enregistrer' : 'Créer l\'utilisateur'}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12) },
    inputError: { borderColor: colors.danger },
    input: { flex: 1, fontSize: scaleFont(15), color: colors.text },
    errorText: { fontSize: scaleFont(12), color: colors.danger, marginTop: scaleSize(4) },
    rolesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8) },
    roleChip: { borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(8), backgroundColor: colors.card },
    roleChipText: { fontSize: scaleFont(13), color: colors.text, fontWeight: '500' },
    submitBtn: { borderRadius: scaleSize(14), paddingVertical: scaleSize(16), alignItems: 'center', marginTop: scaleSize(8), marginBottom: scaleSize(30) },
    submitText: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
});

export default UserFormScreen;
