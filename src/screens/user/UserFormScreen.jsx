import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert,  } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import { createUser, updateUser } from '../../services/userService';
import { apiClient } from '../../services/authService';
import { ROLES } from '../../constants';
import { useAppTheme, scaleSize } from '../../theme/theme';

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

    const styles = makeStyles(colors, scaleSize);

    return (
        <SafeAreaView style={styles.container}>
            <Header title={isEdit ? 'Modifier utilisateur' : 'Nouvel utilisateur'} />
            <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">

                {/* Nom */}
                <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Nom *</Text>
                    <View style={[styles.inputRow, errors.name && styles.inputError]}>
                        <Ionicons name="person-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                        <TextInput style={styles.input} placeholder="Nom complet" placeholderTextColor={colors.textMuted}
                            value={form.name} onChangeText={(v) => { setForm(p => ({ ...p, name: v })); if (errors.name) setErrors(p => ({ ...p, name: null })); }} />
                    </View>
                    {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
                </View>

                {/* Email */}
                <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Email *</Text>
                    <View style={[styles.inputRow, errors.email && styles.inputError]}>
                        <Ionicons name="mail-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                        <TextInput style={styles.input} placeholder="email@example.com" placeholderTextColor={colors.textMuted}
                            value={form.email} keyboardType="email-address" autoCapitalize="none"
                            onChangeText={(v) => { setForm(p => ({ ...p, email: v })); if (errors.email) setErrors(p => ({ ...p, email: null })); }} />
                    </View>
                    {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
                </View>

                {/* Password */}
                <View style={styles.fieldGroup}>
                    <Text style={styles.label}>{isEdit ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe *'}</Text>
                    <View style={[styles.inputRow, errors.password && styles.inputError]}>
                        <Ionicons name="lock-closed-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                        <TextInput style={styles.input} placeholder="••••••••" placeholderTextColor={colors.textMuted}
                            value={form.password} secureTextEntry={!showPass}
                            onChangeText={(v) => { setForm(p => ({ ...p, password: v })); if (errors.password) setErrors(p => ({ ...p, password: null })); }} />
                        <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                            <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={scaleSize(18)} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>
                    {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
                </View>

                {/* Rôles */}
                <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Rôle(s) *</Text>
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
                </View>

                <TouchableOpacity
                    style={[styles.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                    onPress={handleSubmit} disabled={loading}
                >
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>{isEdit ? 'Enregistrer' : 'Créer'}</Text>}
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { padding: scaleSize(16) },
    fieldGroup: { marginBottom: scaleSize(16) },
    label: { fontSize: scaleSize(13), fontWeight: '600', color: colors.textSecondary, marginBottom: scaleSize(6) },
    inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12) },
    inputError: { borderColor: colors.danger },
    input: { flex: 1, fontSize: scaleSize(16), color: colors.text },
    errorText: { fontSize: scaleSize(12), color: colors.danger, marginTop: scaleSize(4) },
    rolesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8) },
    roleChip: { borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(8), backgroundColor: colors.card },
    roleChipText: { fontSize: scaleSize(13), color: colors.text, fontWeight: '500' },
    submitBtn: { borderRadius: scaleSize(12), paddingVertical: scaleSize(16), alignItems: 'center', marginTop: scaleSize(8), marginBottom: scaleSize(30) },
    submitText: { color: '#fff', fontSize: scaleSize(16), fontWeight: '700' },
});

export default UserFormScreen;