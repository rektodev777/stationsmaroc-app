import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import FormScreenLayout from '../../components/layout/FormScreenLayout';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import FormFooter from '../../components/FormFooter';
import ReadOnlyField from '../../components/ReadOnlyField';
import { createSupplier, updateSupplier } from '../../services/supplierService';
import { getPartners } from '../../services/partnerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';

const SupplierFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const { mode = 'create' } = route.params || {};
    const existing = route.params?.supplier || null;
    const isEdit   = mode === 'edit' || (mode !== 'create' && !!existing);
    const isView   = mode === 'view';
    const canViewAll = hasPermission('all');

    const [form, setForm] = useState({
        name:       existing?.name       || '',
        phone:      existing?.phone      || '',
        email:      existing?.email      || '',
        address:    existing?.address    || '',
        ice:        existing?.ice        || '',
        rc:         existing?.rc         || '',
        partner_id: existing?.partner_id || '',
    });
    const [loading, setLoading] = useState(false);
    const [errors,  setErrors]  = useState({});
    const [partners,          setPartners]          = useState([]);
    const [showPartnerPicker, setShowPartnerPicker] = useState(false);

    useEffect(() => {
        if (!canViewAll) return;
        (async () => {
            try {
                const p = await getPartners();
                setPartners(Array.isArray(p) ? p : []);
            } catch (_) {}
        })();
    }, [canViewAll]);

    const validate = () => {
        const e = {};
        if (!form.name.trim())                                 e.name  = 'Le nom est requis';
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email invalide';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            if (isEdit) await updateSupplier(existing.id, form, navigation);
            else        await createSupplier(form, navigation);
            navigation.goBack();
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally     { setLoading(false); }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    const FIELDS = [
        { label: 'Nom *',     field: 'name',    placeholder: 'Nom du fournisseur',      icon: 'business-outline',       kb: 'default'       },
        { label: 'RC',        field: 'rc',      placeholder: 'RC',                      icon: 'receipt-outline',        kb: 'default'       },
        { label: 'ICE',       field: 'ice',     placeholder: 'ICE fiscal',              icon: 'document-text-outline',  kb: 'default'       },
        { label: 'Adresse',   field: 'address', placeholder: 'Adresse complète',        icon: 'location-outline',       kb: 'default'       },
        { label: 'Email',     field: 'email',   placeholder: 'contact@fournisseur.ma',  icon: 'mail-outline',           kb: 'email-address' },
        { label: 'Téléphone', field: 'phone',   placeholder: '+212 6XX XXX XXX',        icon: 'call-outline',           kb: 'phone-pad'     },
    ];

    const formFooter = !isView ? (
        <FormFooter>
            <TouchableOpacity
                style={[s.btn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                onPress={handleSubmit}
                disabled={loading}
                activeOpacity={0.85}
            >
                {loading ? <ActivityIndicator color="#fff" size="small" /> : (
                    <View style={s.btnRow}>
                        <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                        <Text style={s.btnTxt}>{isEdit ? 'Enregistrer' : 'Créer le fournisseur'}</Text>
                    </View>
                )}
            </TouchableOpacity>
        </FormFooter>
    ) : null;

    return (
        <FormScreenLayout
            title={isView ? 'Détail fournisseur' : isEdit ? 'Modifier fournisseur' : 'Nouveau fournisseur'}
            contentContainerStyle={{ paddingBottom: scaleSize(24) }}
            footer={formFooter}
        >
                    <FormSection title="Informations générales">

                        {canViewAll && !isView && (
                            <>
                                <FormLabel label="Partenaire" error={errors.partner} />
                                <TouchableOpacity
                                    style={[s.pickerBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }, errors.partner && { borderColor: colors.danger }]}
                                    onPress={() => setShowPartnerPicker(!showPartnerPicker)}
                                >
                                    <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerBtnText, { color: form.partner_id ? colors.text : colors.textMuted, flex: 1 }]}>
                                        {form.partner_id
                                            ? partners.find(p => p.id === form.partner_id)?.name || 'Partenaire inconnu'
                                            : '— Global —'}
                                    </Text>
                                    <Ionicons name={showPartnerPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showPartnerPicker && (
                                    <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        <TouchableOpacity
                                            style={[s.dropdownItem, !form.partner_id && { backgroundColor: colors.primary + '12' }]}
                                            onPress={() => { setField('partner_id', ''); setShowPartnerPicker(false); }}
                                        >
                                            <View style={s.radioRow}>
                                                <View style={[s.radio, !form.partner_id && s.radioSelected]}>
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
                                                <View style={s.radioRow}>
                                                    <View style={[s.radio, form.partner_id === p.id && s.radioSelected]}>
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

                        {FIELDS.map(({ label, field, placeholder, icon, kb }) => (
                            <View key={field}>
                            <FormLabel label={label} error={errors[field]} />
                                {isView ? (
                                    <ReadOnlyField icon={icon} value={form[field]} color={errors[field] ? colors.danger : undefined} />
                                ) : (
                                    <>
                                        <View style={[s.inputRow, errors[field] && s.inputErr]}>
                                            <View style={s.inputIcon}>
                                                <Ionicons
                                                    name={icon}
                                                    size={scaleSize(17)}
                                                    color={errors[field] ? colors.danger : colors.primary}
                                                />
                                            </View>
                                            <TextInput
                                                style={[s.input, { color: colors.text }]}
                                                placeholder={placeholder}
                                                placeholderTextColor={colors.textMuted}
                                                value={form[field]}
                                                onChangeText={v => setField(field, v)}
                                                keyboardType={kb}
                                                autoCapitalize={kb === 'email-address' ? 'none' : 'sentences'}
                                                autoCorrect={false}
                                            />
                                        </View>
                                        {errors[field] ? (
                                            <View style={s.errRow}>
                                                <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                                <Text style={s.errTxt}>{errors[field]}</Text>
                                            </View>
                                        ) : null}
                                    </>
                                )}
                                {field !== FIELDS[FIELDS.length - 1].field ? <View style={{ height: scaleSize(10) }} /> : null}
                            </View>
                        ))}
                    </FormSection>

        </FormScreenLayout>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: scaleSize(12), borderWidth: 1,
        minHeight: scaleSize(48), paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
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
    inputRow: {
        minHeight: scaleSize(48), flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg,
        borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(10),
    },
    inputErr:  { borderColor: colors.danger },
    inputIcon: {
        width: scaleSize(28), height: scaleSize(36),
        justifyContent: 'center', alignItems: 'flex-start',
    },
    input:  { flex: 1, height: scaleSize(48), fontSize: scaleFont(14), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(8) },
    errRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4) },
    errTxt: { fontSize: scaleFont(12), color: colors.danger, flex: 1 },
    btn: { minHeight: scaleSize(50), borderRadius: scaleSize(12), alignItems: 'center', justifyContent: 'center' },
    btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
    btnTxt: { color: '#fff', fontSize: scaleFont(15), fontWeight: '600' },
});

export default SupplierFormScreen;
