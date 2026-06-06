import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert, Image,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { getTransferById, createTransfer, updateTransfer } from '../../services/transferService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';
import { PAYMENT_MODES } from '../../constants';

const TransferFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { transferId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        amount:       '',
        date:         new Date().toISOString().split('T')[0],
        note:         '',
            payment_mode: 'espece',
    });
    const [attachment,    setAttachment]   = useState(null);
    const [existingAttachment, setExistingAttachment] = useState(null);
    const [errors,        setErrors]       = useState({});
    const [loading,       setLoading]      = useState(true);
    const [submitting,    setSubmitting]   = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                if (transferId) {
                    const result = await getTransferById(transferId);
                    if (result.success) {
                        const p = result.data;
                        setForm({
                            amount:       (p.amount || '').toString(),
                            date:         p.date || new Date().toISOString().split('T')[0],
                            note:         p.note || p.notes || '',
                            payment_mode: p.payment_mode || 'espece',
                        });
                        if (p.piece_jointe) {
                            setExistingAttachment(p.piece_jointe);
                        }
                    } else {
                        Alert.alert('Erreur', result.message || 'Transfert introuvable');
                    }
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [transferId]);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    const pickImage = async () => {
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
            setAttachment(result.assets[0]);
            setExistingAttachment(null);
        }
    };

    const removeAttachment = () => {
        setAttachment(null);
        setExistingAttachment(null);
    };

    const validate = () => {
        const e = {};
        if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Montant requis';
        if (!form.date) e.date = 'Date requise';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                amount: form.amount,
                date: form.date,
                note: form.note,
                payment_mode: form.payment_mode,
            };

            if (attachment) {
                payload.piece_jointe = {
                    uri: attachment.uri,
                    name: attachment.fileName || attachment.uri.split('/').pop(),
                    type: attachment.mimeType || 'image/jpeg',
                };
            } else if (isEdit && !existingAttachment) {
                payload.piece_jointe = null;
            }

            let result;
            if (isEdit) {
                result = await updateTransfer(transferId, payload);
            } else {
                result = await createTransfer(payload);
            }

            if (result.success) {
                navigation.goBack();
            } else {
                Alert.alert('Erreur', result.message || 'Une erreur est survenue');
            }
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
            <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? 'Détail transfert' : isEdit ? 'Modifier transfert' : 'Nouveau transfert'}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    {/* ── Informations ── */}
                    <SectionCard title="INFORMATIONS" icon="information-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>

                        <FieldLabel label="Montant *" error={errors.amount} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Text style={[s.currencyPrefix, { color: colors.primary }]}>MAD</Text>
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.amount}
                                onChangeText={v => setField('amount', v)}
                                placeholder="0.00"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Date *" error={errors.date} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.date}
                                onChangeText={v => setField('date', v)}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Notes" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, { alignItems: 'flex-start', paddingVertical: scaleSize(10) }, isView && { backgroundColor: colors.surface2 }]}>
                            <TextInput
                                style={[s.input, { color: colors.text, height: scaleSize(80), textAlignVertical: 'top' }]}
                                value={form.note}
                                onChangeText={v => setField('note', v)}
                                placeholder="Notes optionnelles..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                editable={!isView}
                            />
                        </View>

                        {/* Mode de paiement */}
                        <FieldLabel label="Mode de paiement" scaleFont={scaleFont} colors={colors} />
                        <View style={s.statusRow}>
                            {PAYMENT_MODES.map(pm => (
                                <TouchableOpacity
                                    key={pm.value}
                                    style={[
                                        s.statusChip,
                                        { borderColor: colors.primary },
                                        form.payment_mode === pm.value && { backgroundColor: colors.primary },
                                        isView && form.payment_mode !== pm.value && { opacity: 0.4 },
                                    ]}
                                    onPress={() => !isView && setField('payment_mode', pm.value)}
                                    disabled={isView}
                                >
                                    <Text style={[
                                        s.statusChipText,
                                        { color: form.payment_mode === pm.value ? '#fff' : colors.primary }
                                    ]}>
                                        {pm.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </SectionCard>

                    {/* ── Pièce jointe ── */}
                    <SectionCard title="PIÈCE JOINTE" icon="paperclip" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        {existingAttachment ? (
                            <View style={s.attachPreview}>
                                <Image source={{ uri: existingAttachment }} style={s.attachImage} />
                                {!isView && (
                                    <TouchableOpacity style={s.removeAttachBtn} onPress={removeAttachment}>
                                        <Ionicons name="close-circle" size={scaleSize(22)} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : attachment ? (
                            <View style={s.attachPreview}>
                                <Image source={{ uri: attachment.uri }} style={s.attachImage} />
                                {!isView && (
                                    <TouchableOpacity style={s.removeAttachBtn} onPress={removeAttachment}>
                                        <Ionicons name="close-circle" size={scaleSize(22)} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : (
                            !isView && (
                                <TouchableOpacity style={[s.attachBtn, { borderColor: colors.primary }]} onPress={pickImage}>
                                    <Ionicons name="image-outline" size={scaleSize(22)} color={colors.primary} />
                                    <Text style={[s.attachBtnText, { color: colors.primary }]}>Ajouter une pièce jointe</Text>
                                </TouchableOpacity>
                            )
                        )}
                        {isView && !existingAttachment && !attachment && (
                            <Text style={[s.noAttachText, { color: colors.textMuted }]}>Aucune pièce jointe</Text>
                        )}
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer le transfert'}</Text>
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
    currencyPrefix: { fontSize: scaleFont(14), fontWeight: '700', marginRight: scaleSize(8) },
    statusRow:      { flexDirection: 'row', gap: scaleSize(8), marginBottom: scaleSize(14) },
    statusChip: {
        flex: 1, borderRadius: scaleSize(10), borderWidth: 1.5,
        paddingVertical: scaleSize(10), alignItems: 'center',
    },
    statusChipText: { fontSize: scaleFont(12), fontWeight: '700' },
    attachBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderRadius: scaleSize(12), borderWidth: 1.5, borderStyle: 'dashed',
        paddingVertical: scaleSize(14), gap: scaleSize(8),
    },
    attachBtnText: { fontSize: scaleFont(14), fontWeight: '600' },
    attachPreview: {
        borderRadius: scaleSize(12), overflow: 'hidden',
        position: 'relative',
    },
    attachImage: {
        width: '100%', height: scaleSize(180),
        borderRadius: scaleSize(12),
    },
    removeAttachBtn: {
        position: 'absolute', top: scaleSize(8), right: scaleSize(8),
        backgroundColor: colors.card, borderRadius: scaleSize(14),
    },
    noAttachText: { fontSize: scaleFont(13), textAlign: 'center', paddingVertical: scaleSize(10) },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default TransferFormScreen;
