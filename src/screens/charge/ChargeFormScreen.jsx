import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';
import { createCharge, updateCharge, getChargeById } from '../../services/chargeService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton';
import DatePickerField from '../../components/DatePickerField';
import { useAuth } from '../../context/AuthContext';

const PAYMENT_OPTIONS = [
    { label: 'Espèce', value: 'espece', icon: 'cash-outline' },
    { label: 'Chèque', value: 'cheque', icon: 'document-text-outline' },
    { label: 'Virement', value: 'virement', icon: 'swap-horizontal-outline' },
];

// Fonction pour formater la date en JJ/MM/AAAA
const formatDateDisplay = (dateStr) => {
    if (!dateStr) return 'Non définie';
    try {
        if (dateStr.includes('-') && dateStr.length === 10) {
            const parts = dateStr.split('-');
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        if (dateStr.includes('T')) {
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
                const day = date.getDate().toString().padStart(2, '0');
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const year = date.getFullYear();
                return `${day}/${month}/${year}`;
            }
        }
        return dateStr;
    } catch (e) {
        return dateStr || 'Non définie';
    }
};

const ChargeFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const { chargeId, mode = 'create' } = route.params || {};
    const isEdit = mode === 'edit';
    const isViewMode = mode === 'view';

    // 🔥 Permissions
    const canCreate = hasPermission('charges.create') || hasPermission('all');
    const canEdit = hasPermission('charges.edit') || hasPermission('all');
    const canView = hasPermission('charges.show') || hasPermission('all');
    const canViewAll = hasPermission('all');

    const [form, setForm] = useState({
        montant: '',
        payment_mode: 'espece',
        date: new Date().toISOString().split('T')[0],
        commentaire: '',
    });
    const [loading, setLoading] = useState(!!chargeId);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [chargeData, setChargeData] = useState(null);

    useEffect(() => {
        if (!chargeId) return;
        (async () => {
            try {
                const data = await getChargeById(chargeId, navigation);
                const charge = data.charge || data;
                setChargeData(charge);

                // Nettoyer la date
                let chargeDate = charge.date || new Date().toISOString().split('T')[0];
                if (chargeDate && chargeDate.includes('T')) {
                    chargeDate = chargeDate.split('T')[0];
                }

                setForm({
                    montant: charge.montant?.toString() || '',
                    payment_mode: charge.payment_mode || 'espece',
                    date: chargeDate,
                    commentaire: charge.commentaire || '',
                });
            } catch (e) {
                Alert.alert('Erreur', e.message);
                navigation.goBack();
            } finally {
                setLoading(false);
            }
        })();
    }, [chargeId]);

    const validate = () => {
        const e = {};
        if (!form.montant || isNaN(Number(form.montant)) || Number(form.montant) <= 0)
            e.montant = 'Le montant doit être un nombre positif';
        if (!form.date) e.date = 'La date est requise';
        if (!form.payment_mode) e.payment_mode = 'Le mode de paiement est requis';
        if (!form.commentaire.trim()) e.commentaire = 'Un commentaire est requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (isViewMode || !validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                montant: parseFloat(form.montant),
                payment_mode: form.payment_mode,
                date: form.date,
                commentaire: form.commentaire.trim(),
            };

            if (isEdit) {
                await updateCharge(chargeId, payload, navigation);
            } else {
                await createCharge(payload, navigation);
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const setField = (field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: null }));
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    if (loading) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="" showBackButton />
                <FormSkeleton />
            </SafeAreaView>
        );
    }

    // Vérifier les permissions pour l'affichage
    if (isViewMode && !canView) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="Accès non autorisé" showBackButton />
                <View style={s.unauthorizedContainer}>
                    <Ionicons name="lock-closed-outline" size={scaleSize(60)} color={colors.danger} />
                    <Text style={[s.unauthorizedText, { color: colors.text }]}>
                        Vous n'avez pas la permission de voir cette charge.
                    </Text>
                    <TouchableOpacity
                        style={[s.btn, { backgroundColor: colors.primary }]}
                        onPress={() => navigation.goBack()}
                    >
                        <Text style={s.btnTxt}>Retour</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    const title = isViewMode ? 'Détails charge' : isEdit ? 'Modifier charge' : 'Nouvelle charge';

    return (
        <SafeAreaView style={s.container}>
            <Header title={title} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="DÉTAILS DE LA CHARGE" icon="cash-outline">
                        {/* ── Utilisateur (visible en mode view) ── */}
                        {isViewMode && chargeData?.user && (
                            <>
                                <FormLabel label="Utilisateur" />
                                <ReadOnlyField icon="person-outline" value={chargeData.user.name} />
                                <View style={{ height: scaleSize(14) }} />
                            </>
                        )}

                        {/* ── Partenaire (visible uniquement si permission 'all') ── */}
                        {isViewMode && chargeData?.partner && canViewAll && (
                            <>
                                <FormLabel label="Partenaire" />
                                <ReadOnlyField icon="business-outline" value={chargeData.partner.name} />
                                <View style={{ height: scaleSize(14) }} />
                            </>
                        )}

                        {/* ── Montant ── */}
                        <FormLabel label="Montant (MAD) *" error={errors.montant} />
                        {isViewMode ? (
                            <ReadOnlyField icon="cash-outline" value={`${form.montant} MAD`} />
                        ) : (
                            <>
                                <View style={[s.inputRow, errors.montant && s.inputErr]}>
                                    <View style={s.inputIcon}>
                                        <Ionicons name="cash-outline" size={scaleSize(17)}
                                            color={errors.montant ? colors.danger : colors.primary} />
                                    </View>
                                    <TextInput
                                        style={[s.input, { color: colors.text }]}
                                        placeholder="Ex: 250.00"
                                        placeholderTextColor={colors.textMuted}
                                        value={form.montant}
                                        onChangeText={v => setField('montant', v)}
                                        keyboardType="decimal-pad"
                                    />
                                </View>
                                {errors.montant ? (
                                    <View style={s.errRow}>
                                        <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                        <Text style={s.errTxt}>{errors.montant}</Text>
                                    </View>
                                ) : null}
                            </>
                        )}

                        <View style={{ height: scaleSize(14) }} />

                        {/* ── Date ── */}
                        <FormLabel label="Date *" error={errors.date} />
                        {isViewMode ? (
                            <ReadOnlyField icon="calendar-outline" value={formatDateDisplay(form.date)} />
                        ) : (
                            <DatePickerField value={form.date} onChange={v => setField('date', v)} readOnly={isViewMode} />
                        )}

                        <View style={{ height: scaleSize(14) }} />

                        {/* ── Mode de paiement ── */}
                        <FormLabel label="Mode de paiement *" error={errors.payment_mode} />
                        {isViewMode ? (
                            <ReadOnlyField icon="card-outline" value={PAYMENT_OPTIONS.find(o => o.value === form.payment_mode)?.label || form.payment_mode} />
                        ) : (
                            <>
                                <View style={s.paymentRow}>
                                    {PAYMENT_OPTIONS.map(opt => {
                                        const active = form.payment_mode === opt.value;
                                        return (
                                            <TouchableOpacity
                                                key={opt.value}
                                                style={[
                                                    s.paymentChip,
                                                    active && { backgroundColor: colors.primary, borderColor: colors.primary },
                                                    !active && { backgroundColor: colors.inputBg, borderColor: colors.border },
                                                ]}
                                                onPress={() => setField('payment_mode', opt.value)}
                                            >
                                                <Ionicons
                                                    name={opt.icon}
                                                    size={scaleSize(14)}
                                                    color={active ? '#fff' : colors.textMuted}
                                                />
                                                <Text style={[s.paymentChipTxt, { color: active ? '#fff' : colors.textMuted }]}>
                                                    {opt.label}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                                {errors.payment_mode ? (
                                    <View style={s.errRow}>
                                        <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                        <Text style={s.errTxt}>{errors.payment_mode}</Text>
                                    </View>
                                ) : null}
                            </>
                        )}

                        <View style={{ height: scaleSize(14) }} />

                        {/* ── Commentaire ── */}
                        <FormLabel label="Commentaire / Description *" error={errors.commentaire} />
                        {isViewMode ? (
                            <ReadOnlyField icon="chatbox-outline" value={form.commentaire} multiline />
                        ) : (
                            <>
                                <View style={[s.inputRow, s.inputMultiRow, errors.commentaire && s.inputErr]}>
                                    <View style={[s.inputIcon, { alignSelf: 'flex-start', paddingTop: scaleSize(14) }]}>
                                        <Ionicons name="chatbox-outline" size={scaleSize(17)}
                                            color={errors.commentaire ? colors.danger : colors.primary} />
                                    </View>
                                    <TextInput
                                        style={[s.input, s.inputMulti, { color: colors.text }]}
                                        placeholder="Ex: Achat de fournitures bureau"
                                        placeholderTextColor={colors.textMuted}
                                        value={form.commentaire}
                                        onChangeText={v => setField('commentaire', v)}
                                        multiline
                                        numberOfLines={4}
                                    />
                                </View>
                                {errors.commentaire ? (
                                    <View style={s.errRow}>
                                        <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                        <Text style={s.errTxt}>{errors.commentaire}</Text>
                                    </View>
                                ) : null}
                            </>
                        )}
                    </FormSection>

                    {!isViewMode && (
                        <TouchableOpacity
                            style={[s.btn, { backgroundColor: colors.primary }, submitting && { opacity: 0.7 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                            activeOpacity={0.85}
                        >
                            {submitting ? <ActivityIndicator color="#fff" /> : (
                                <View style={s.btnRow}>
                                    <Ionicons name={isEdit ? 'save-outline' : 'add-circle-outline'} size={scaleSize(20)} color="#fff" />
                                    <Text style={s.btnTxt}>{isEdit ? 'Enregistrer' : 'Créer la charge'}</Text>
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
        backgroundColor: colors.inputBg,
        borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden',
    },
    inputMultiRow: { alignItems: 'flex-start' },
    inputErr: { borderColor: colors.danger },
    inputIcon: {
        width: scaleSize(46), height: scaleSize(50),
        justifyContent: 'center', alignItems: 'center',
        borderRightWidth: 1, borderRightColor: colors.border,
        backgroundColor: colors.primarySoft,
    },
    input: { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
    inputMulti: { height: scaleSize(100), textAlignVertical: 'top' },
    errRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4) },
    errTxt: { fontSize: scaleFont(12), color: colors.danger, flex: 1 },
    paymentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8), marginBottom: scaleSize(14) },
    paymentChip: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(5),
        borderRadius: scaleSize(10), borderWidth: 1,
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
    },
    paymentChipTxt: { fontSize: scaleFont(12), fontWeight: '600' },
    btn: {
        borderRadius: scaleSize(14),
        paddingVertical: scaleSize(16),
        alignItems: 'center', justifyContent: 'center',
        marginTop: scaleSize(8),
    },
    btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
    btnTxt: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
    unauthorizedContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: scaleSize(20),
    },
    unauthorizedText: {
        fontSize: scaleFont(16),
        textAlign: 'center',
        marginVertical: scaleSize(20),
    },
});

export default ChargeFormScreen;