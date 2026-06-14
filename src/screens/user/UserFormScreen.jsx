import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';
import { createUser, updateUser, getUser } from '../../services/userService';
import { apiClient } from '../../services/authService';
import { getPartners } from '../../services/partnerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../constants';
import FormSkeleton from '../../components/FormSkeleton';

const UserFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const existing = route.params?.user || null;
    const mode = route.params?.mode || (existing ? 'edit' : 'create');
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const canViewAll = hasPermission('all');
    const existingRoles = existing?.roles
        ? (Array.isArray(existing.roles)
            ? existing.roles.map(r => typeof r === 'object' ? r.name : r)
            : [existing.roles].map(r => typeof r === 'object' ? r.name : r))
        : [];

    const [availableRoles, setAvailableRoles] = useState(
        Object.values(ROLES).map(name => ({ name }))
    );
    const [partners, setPartners] = useState([]);
    const [form, setForm] = useState({
        name: existing?.name || '',
        email: existing?.email || '',
        phone: existing?.phone || '',
        password: '',
        password_confirmation: '',
        role: existingRoles,
        active: existing?.active !== undefined ? existing.active : true,
        partner_id: existing?.partner_id || '',
    });
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [errors, setErrors] = useState({});
    const [showPass, setShowPass] = useState(false);
    const [showPassConfirm, setShowPassConfirm] = useState(false);
    const [showPartnerPicker, setShowPartnerPicker] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const res = await apiClient.get('/roles');
                if (res.data?.success && Array.isArray(res.data.data)) {
                    setAvailableRoles(res.data.data);
                }
            } catch {
                // fallback silencieux
            }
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

    const globalRoles = availableRoles.filter(r => !r.partner_id);
    const partnerRoles = availableRoles.filter(r => r.partner_id);
    const partnerRolesGrouped = {};
    partnerRoles.forEach(r => {
        if (!partnerRolesGrouped[r.partner_id]) partnerRolesGrouped[r.partner_id] = [];
        partnerRolesGrouped[r.partner_id].push(r);
    });

    useEffect(() => {
        if (!existing || !existing.id) return;
        if (isView || isEdit) {
            (async () => {
                setFetching(true);
                try {
                    const u = await getUser(existing.id, navigation);
                    if (u) {
                        setForm(p => ({
                            ...p,
                            name: u.name || '',
                            email: u.email || '',
                            phone: u.phone || '',
                            active: u.active !== undefined ? u.active : true,
                            partner_id: u.partner_id || '',
                            role: u.roles
                                ? (Array.isArray(u.roles)
                                    ? u.roles.map(r => typeof r === 'object' ? r.name : r)
                                    : [u.roles].map(r => typeof r === 'object' ? r.name : r))
                                : p.role,
                        }));
                    }
                } catch (_) {}
                setFetching(false);
            })();
        }
    }, [existing?.id]);

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom est requis';
        if (!form.email || !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email invalide';
        if (!isEdit && !form.password) e.password = 'Mot de passe requis';
        if (form.password && form.password !== form.password_confirmation) e.password_confirmation = 'Les mots de passe ne correspondent pas';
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
            const payload = {
                name: form.name,
                email: form.email,
                phone: form.phone,
                roles: form.role,
                active: form.active ? '1' : '0',
                password: form.password || undefined,
                password_confirmation: form.password || undefined,
            };
            if (form.partner_id) payload.partner_id = form.partner_id;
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

    if (fetching) return (
        <SafeAreaView style={styles.container}>
            <Header title="Chargement..." showBackButton />
            <FormSkeleton />
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={styles.container}>
            <Header title={isView ? 'Détail utilisateur' : isEdit ? 'Modifier utilisateur' : 'Nouvel utilisateur'} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}>
                    <FormSection title="INFORMATIONS" icon="person-outline">

                        {canViewAll && !isView && (
                            <>
                                <FormLabel label="Partenaire" />
                                <TouchableOpacity
                                    style={[styles.pickerBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                                    onPress={() => setShowPartnerPicker(!showPartnerPicker)}
                                >
                                    <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[styles.pickerBtnText, { color: form.partner_id ? colors.text : colors.textMuted, flex: 1 }]}>
                                        {form.partner_id
                                            ? partners.find(p => p.id === form.partner_id)?.name || 'Partenaire inconnu'
                                            : '— Global —'}
                                    </Text>
                                    <Ionicons name={showPartnerPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showPartnerPicker && (
                                    <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        <TouchableOpacity
                                            style={[styles.dropdownItem, !form.partner_id && { backgroundColor: colors.primary + '12' }]}
                                            onPress={() => { setField('partner_id', ''); setShowPartnerPicker(false); }}
                                        >
                                            <View style={styles.radioRow}>
                                                <View style={[styles.radio, !form.partner_id && styles.radioSelected]}>
                                                    {!form.partner_id && <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />}
                                                </View>
                                                <Text style={[styles.dropdownText, { color: !form.partner_id ? colors.primary : colors.text }]}>— Global —</Text>
                                            </View>
                                        </TouchableOpacity>
                                        {partners.map(p => (
                                            <TouchableOpacity
                                                key={p.id}
                                                style={[styles.dropdownItem, form.partner_id === p.id && { backgroundColor: colors.primary + '12' }]}
                                                onPress={() => { setField('partner_id', p.id); setShowPartnerPicker(false); }}
                                            >
                                                <View style={styles.radioRow}>
                                                    <View style={[styles.radio, form.partner_id === p.id && styles.radioSelected]}>
                                                        {form.partner_id === p.id && <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />}
                                                    </View>
                                                    <Text style={[styles.dropdownText, { color: form.partner_id === p.id ? colors.primary : colors.text }]}>{p.name}</Text>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                                <View style={{ height: scaleSize(6) }} />
                            </>
                        )}

                        {isView ? (
                            <>
                                <FormLabel label="Nom" />
                                <ReadOnlyField icon="person-outline" value={form.name} />
                                <FormLabel label="Email" />
                                <ReadOnlyField icon="mail-outline" value={form.email} />
                                <FormLabel label="Téléphone" />
                                <ReadOnlyField icon="call-outline" value={form.phone || 'Non renseigné'} />
                            </>
                        ) : (
                            <>
                                <FormLabel label="Nom *" error={errors.name} />
                                <View style={[styles.inputRow, errors.name && styles.inputError]}>
                                    <Ionicons name="person-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TextInput style={styles.input} placeholder="Nom complet" placeholderTextColor={colors.textMuted}
                                        value={form.name}
                                        onChangeText={v => setField('name', v)}
                                    />
                                </View>
                                {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}

                                <View style={{ height: scaleSize(14) }} />

                                <FormLabel label="Email *" error={errors.email} />
                                <View style={[styles.inputRow, errors.email && styles.inputError]}>
                                    <Ionicons name="mail-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TextInput style={styles.input} placeholder="email@example.com" placeholderTextColor={colors.textMuted}
                                        value={form.email}
                                        onChangeText={v => setField('email', v)}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                    />
                                </View>
                                {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

                                <View style={{ height: scaleSize(14) }} />

                                <FormLabel label="Téléphone" error={errors.phone} />
                                <View style={[styles.inputRow, errors.phone && styles.inputError]}>
                                    <Ionicons name="call-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TextInput style={styles.input} placeholder="+212 6XX XXX XXX" placeholderTextColor={colors.textMuted}
                                        value={form.phone}
                                        onChangeText={v => setField('phone', v)}
                                        keyboardType="phone-pad"
                                    />
                                </View>
                                {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}
                            </>
                        )}

                        <View style={{ height: scaleSize(14) }} />

                        {!isView && (
                            <>
                                {/* Mot de passe */}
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

                                {/* Confirmation mot de passe */}
                                <FormLabel label={isEdit ? 'Confirmer le nouveau mot de passe' : 'Confirmer le mot de passe *'} error={errors.password_confirmation} />
                                <View style={[styles.inputRow, errors.password_confirmation && styles.inputError]}>
                                    <Ionicons name="lock-closed-outline" size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <TextInput style={styles.input} placeholder="••••••••" placeholderTextColor={colors.textMuted}
                                        value={form.password_confirmation} secureTextEntry={!showPassConfirm}
                                        onChangeText={v => setField('password_confirmation', v)} />
                                    <TouchableOpacity onPress={() => setShowPassConfirm(!showPassConfirm)}>
                                        <Ionicons name={showPassConfirm ? 'eye-off-outline' : 'eye-outline'} size={scaleSize(18)} color={colors.textMuted} />
                                    </TouchableOpacity>
                                </View>
                                {errors.password_confirmation ? <Text style={styles.errorText}>{errors.password_confirmation}</Text> : null}

                                <View style={{ height: scaleSize(14) }} />
                            </>
                        )}

                        {/* Actif */}
                        <FormLabel label="Actif" />
                        {isView ? (
                            <ReadOnlyField icon="checkmark-circle-outline" value={form.active ? 'Actif' : 'Inactif'} />
                        ) : (
                            <View style={styles.switchRow}>
                                <Text style={[styles.switchLabel, { color: colors.text }]}>
                                    {form.active ? 'Actif' : 'Inactif'}
                                </Text>
                                <Switch
                                    value={form.active}
                                    onValueChange={v => setField('active', v)}
                                    trackColor={{ false: colors.border, true: colors.primary + '60' }}
                                    thumbColor={form.active ? colors.primary : colors.textMuted}
                                />
                            </View>
                        )}

                        <View style={{ height: scaleSize(14) }} />

                        {/* Rôles */}
                        <FormLabel label="Rôle(s) *" error={errors.role} />
                        {isView ? (
                            <View style={styles.rolesGrid}>
                                {form.role.map(role => (
                                    <View key={role} style={[styles.roleChipView, { backgroundColor: colors.primary + '15', borderColor: colors.primary }]}>
                                        <Text style={[styles.roleChipTextView, { color: colors.primary }]}>{role}</Text>
                                    </View>
                                ))}
                            </View>
                        ) : canViewAll ? (
                            <>
                                {globalRoles.length > 0 && (
                                    <View style={{ marginBottom: scaleSize(10) }}>
                                        <Text style={[styles.groupHeader, { color: colors.textMuted }]}>Rôles globaux</Text>
                                        <View style={styles.rolesGrid}>
                                            {globalRoles.map(r => {
                                                const selected = form.role.includes(r.name);
                                                return (
                                                    <TouchableOpacity key={r.id || r.name}
                                                        style={[styles.roleChip, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                                        onPress={() => toggleRole(r.name)}
                                                    >
                                                        <Text style={[styles.roleChipText, selected && { color: '#fff' }]}>{r.name}</Text>
                                                    </TouchableOpacity>
                                                );
                                            })}
                                        </View>
                                    </View>
                                )}
                                {Object.keys(partnerRolesGrouped).map(pid => {
                                    const partner = partners.find(p => p.id === pid);
                                    return (
                                        <View key={pid} style={{ marginBottom: scaleSize(10) }}>
                                            <Text style={[styles.groupHeader, { color: colors.textMuted }]}>
                                                Rôles {partner ? partner.name : `Partenaire #${pid}`}
                                            </Text>
                                            <View style={styles.rolesGrid}>
                                                {partnerRolesGrouped[pid].map(r => {
                                                    const selected = form.role.includes(r.name);
                                                    return (
                                                        <TouchableOpacity key={r.id || r.name}
                                                            style={[styles.roleChip, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                                            onPress={() => toggleRole(r.name)}
                                                        >
                                                            <Text style={[styles.roleChipText, selected && { color: '#fff' }]}>{r.name}</Text>
                                                        </TouchableOpacity>
                                                    );
                                                })}
                                            </View>
                                        </View>
                                    );
                                })}
                            </>
                        ) : (
                            <View style={styles.rolesGrid}>
                                {availableRoles.map(r => {
                                    const selected = form.role.includes(r.name);
                                    return (
                                        <TouchableOpacity key={r.id || r.name}
                                            style={[styles.roleChip, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                            onPress={() => toggleRole(r.name)}
                                        >
                                            <Text style={[styles.roleChipText, selected && { color: '#fff' }]}>{r.name}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                        {errors.role ? <Text style={styles.errorText}>{errors.role}</Text> : null}
                    </FormSection>

                    {!isView && (
                        <TouchableOpacity
                            style={[styles.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                            onPress={handleSubmit} disabled={loading}
                        >
                            {loading ? <ActivityIndicator color="#fff" /> : (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                    <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                                    <Text style={styles.submitText}>{isEdit ? 'Enregistrer' : "Créer l'utilisateur"}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    )}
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
    groupHeader: { fontSize: scaleFont(12), fontWeight: '600', marginBottom: scaleSize(6), textTransform: 'uppercase', letterSpacing: 0.5 },
    rolesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8) },
    roleChip: { borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(8), backgroundColor: colors.card },
    roleChipText: { fontSize: scaleFont(13), color: colors.text, fontWeight: '500' },
    roleChipView: { borderRadius: scaleSize(20), borderWidth: 1, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(8) },
    roleChipTextView: { fontSize: scaleFont(13), fontWeight: '500' },
    switchRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.card, borderRadius: scaleSize(10),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
    },
    switchLabel: { fontSize: scaleFont(14), fontWeight: '500' },
    submitBtn: { borderRadius: scaleSize(14), paddingVertical: scaleSize(16), alignItems: 'center', marginTop: scaleSize(8), marginBottom: scaleSize(30) },
    submitText: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
});

export default UserFormScreen;
