import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, Switch,  } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import { createBorne, updateBorne, getBorne } from '../../services/borneService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const BorneFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { colors, isTablet } = useAppTheme();

    const { borneId, mode = 'create' } = route.params || {};
    const isEdit       = mode === 'edit';
    const isCreate     = mode === 'create';
    const isViewMode   = mode === 'view';

    const [form, setForm] = useState({
        name:   '',
        litre:  '0',
        active: true,
    });
    const [loading,    setLoading]    = useState(false);
    const [fetching,   setFetching]   = useState(!!borneId);
    const [errors,     setErrors]     = useState({});

    /* ── Load existing borne ── */
    useEffect(() => {
        if (!borneId) return;
        (async () => {
            try {
                const data = await getBorne(borneId);
                setForm({
                    name:   data?.name   ?? '',
                    litre:  data?.litre?.toString() ?? '0',
                    active: data?.active !== false,
                });
            } catch (e) {
                Alert.alert('Erreur', e.message);
                navigation.goBack();
            } finally {
                setFetching(false);
            }
        })();
    }, [borneId]);

    /* ── Validation ── */
    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom est requis';
        if (isCreate) {
            const v = parseFloat(form.litre);
            if (isNaN(v))  e.litre = 'Valeur invalide';
            else if (v < 0) e.litre = 'Doit être positif';
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    /* ── Submit ── */
    const handleSubmit = async () => {
        if (isViewMode || !validate()) return;
        setLoading(true);
        try {
            const payload = {
                name:   form.name.trim(),
                active: form.active,
                ...(isCreate && { litre: parseFloat(form.litre) }),
            };
            if (isEdit)   await updateBorne(borneId, payload);
            else          await createBorne(payload);
            navigation.goBack();
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally     { setLoading(false); }
    };

    const setField = useCallback((field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    }, [errors]);

    const handleLitreChange = (text) => {
        const cleaned = text.replace(/[^0-9.]/g, '');
        const parts   = cleaned.split('.');
        if (parts.length > 2) return;
        if (parts[1]?.length > 2) return;
        setField('litre', cleaned);
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (fetching) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="Chargement..." />
                <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
            </SafeAreaView>
        );
    }

    const TEXT_FIELDS = [
        {
            label:       'Nom *',
            field:       'name',
            placeholder: 'Nom de la borne',
            icon:        'business-outline',
            kb:          'default',
            editable:    !isViewMode,
        },
        ...(isCreate ? [{
            label:       'Litres *',
            field:       'litre',
            placeholder: '0.00',
            icon:        'water-outline',
            kb:          'decimal-pad',
            editable:    true,
            onChangeText: handleLitreChange,
        }] : [{
            label:       'Litres',
            field:       'litre',
            placeholder: '0.00',
            icon:        'water-outline',
            kb:          'decimal-pad',
            editable:    false,
        }]),
    ];

    return (
        <SafeAreaView style={s.container}>
            <Header title={isViewMode ? 'Détails borne' : isEdit ? 'Modifier borne' : 'Nouvelle borne'} />

            <ScrollView
                style={s.scroll}
                contentContainerStyle={s.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* ── Form card ── */}
                <View style={s.card}>
                    {TEXT_FIELDS.map(({ label, field, placeholder, icon, kb, editable, onChangeText }) => (
                        <View key={field} style={s.fieldGroup}>
                            <Text style={s.label}>{label}</Text>
                            <View style={[
                                s.inputRow,
                                errors[field] && s.inputErr,
                                !editable     && s.inputDisabled,
                            ]}>
                                <View style={s.inputIcon}>
                                    <Ionicons
                                        name={icon}
                                        size={scaleSize(17)}
                                        color={errors[field] ? colors.danger : colors.primary}
                                    />
                                </View>
                                <TextInput
                                    style={[s.input, { color: editable ? colors.text : colors.textMuted }]}
                                    placeholder={placeholder}
                                    placeholderTextColor={colors.textMuted}
                                    value={form[field]}
                                    onChangeText={onChangeText ?? (v => setField(field, v))}
                                    keyboardType={kb}
                                    autoCapitalize={kb === 'email-address' ? 'none' : 'sentences'}
                                    autoCorrect={false}
                                    editable={editable}
                                />
                            </View>
                            {errors[field] ? (
                                <View style={s.errRow}>
                                    <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                    <Text style={s.errTxt}>{errors[field]}</Text>
                                </View>
                            ) : null}
                        </View>
                    ))}

                    {/* ── Status switch ── */}
                    <View style={s.switchRow}>
                        <View style={s.switchLeft}>
                            <View style={s.inputIcon}>
                                <Ionicons name="power-outline" size={scaleSize(17)} color={colors.primary} />
                            </View>
                            <Text style={[s.label, { marginBottom: 0 }]}>Statut</Text>
                        </View>
                        {isViewMode ? (
                            <View style={[
                                s.statusBadge,
                                { backgroundColor: form.active ? colors.successSoft ?? '#e6f9f0' : colors.dangerSoft },
                            ]}>
                                <View style={[
                                    s.statusDot,
                                    { backgroundColor: form.active ? colors.success : colors.danger },
                                ]} />
                                <Text style={[s.statusTxt, { color: form.active ? colors.success : colors.danger }]}>
                                    {form.active ? 'Active' : 'Inactive'}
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
                        style={[s.btn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                        onPress={handleSubmit}
                        disabled={loading}
                        activeOpacity={0.85}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <View style={s.btnRow}>
                                <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                                <Text style={s.btnTxt}>{isEdit ? 'Enregistrer les modifications' : 'Créer la borne'}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                )}
            </ScrollView>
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
        inputErr:      { borderColor: colors.danger },
        inputDisabled: { opacity: 0.6 },
        inputIcon: {
            width: scaleSize(46), height: scaleSize(50),
            justifyContent: 'center', alignItems: 'center',
            borderRightWidth: 1, borderRightColor: colors.border,
            backgroundColor: colors.primarySoft,
        },
        input:   { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
        errRow:  { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4) },
        errTxt:  { fontSize: scaleFont(12), color: colors.danger, flex: 1 },

        /* Switch row */
        switchRow: {
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: scaleSize(4),
        },
        switchLeft: {
            flexDirection: 'row', alignItems: 'center', gap: scaleSize(10),
        },
        statusBadge: {
            flexDirection: 'row', alignItems: 'center', gap: scaleSize(5),
            borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(5),
        },
        statusDot: { width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },
        statusTxt: { fontSize: scaleFont(13), fontWeight: '600' },

        /* Button */
        btn: {
            borderRadius: scaleSize(14),
            paddingVertical: scaleSize(16),
            alignItems: 'center', justifyContent: 'center',
        },
        btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
        btnTxt: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
    });
};

export default BorneFormScreen;