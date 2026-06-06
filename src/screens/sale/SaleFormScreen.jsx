import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getSaleById, createSale, updateSale } from '../../services/saleService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';

const SaleFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { saleId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [form, setForm] = useState({
        start_date:         new Date().toISOString().split('T')[0],
        end_date:           new Date().toISOString().split('T')[0],
        total_sales_amount: '',
        total_tpe_amount:   '',
        notes:              '',
    });
    const [errors,    setErrors]    = useState({});
    const [loading,   setLoading]   = useState(true);
    const [submitting,setSubmitting] = useState(false);

    useEffect(() => {
        const init = async () => {
            try {
                if (saleId) {
                    const s = await getSaleById(saleId, navigation);
                    setForm({
                        start_date:         s.start_date || '',
                        end_date:           s.end_date || '',
                        total_sales_amount: (s.total_sales_amount || '').toString(),
                        total_tpe_amount:   (s.total_tpe_amount || '').toString(),
                        notes:              s.notes || '',
                    });
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [saleId]);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    const validate = () => {
        const e = {};
        if (!form.start_date)                                                            e.start_date         = 'Date début requise';
        if (!form.end_date)                                                              e.end_date           = 'Date fin requise';
        if (!form.total_sales_amount || parseFloat(form.total_sales_amount) <= 0)        e.total_sales_amount = 'Montant requis';
        if (form.total_tpe_amount === '' || parseFloat(form.total_tpe_amount) < 0)       e.total_tpe_amount   = 'Montant invalide';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                ...form,
                total_sales_amount: parseFloat(form.total_sales_amount) || 0,
                total_tpe_amount:   parseFloat(form.total_tpe_amount) || 0,
            };
            if (isEdit) await updateSale(saleId, payload, navigation);
            else        await createSale(payload, navigation);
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
            <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header
                title={isView ? 'Détail vente' : isEdit ? 'Modifier vente' : 'Nouvelle vente'}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    {/* ── Période ── */}
                    <SectionCard title="PÉRIODE" icon="calendar-text" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>

                        <FieldLabel label="Date début *" error={errors.start_date} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.start_date}
                                onChangeText={v => setField('start_date', v)}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>

                        <FieldLabel label="Date fin *" error={errors.end_date} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.end_date}
                                onChangeText={v => setField('end_date', v)}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={colors.textMuted}
                                editable={!isView}
                            />
                        </View>
                    </SectionCard>

                    {/* ── Montants ── */}
                    <SectionCard title="MONTANTS" icon="cash-multiple" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>

                        <FieldLabel label="Montant total ventes *" error={errors.total_sales_amount} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <MaterialCommunityIcons name="cash" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.total_sales_amount}
                                onChangeText={v => setField('total_sales_amount', v)}
                                placeholder="0.00"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                editable={!isView}
                            />
                            <Text style={[s.unitText, { color: colors.textMuted }]}>MAD</Text>
                        </View>

                        <FieldLabel label="Montant TPE" error={errors.total_tpe_amount} scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, isView && { backgroundColor: colors.surface2 }]}>
                            <MaterialCommunityIcons name="credit-card-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <TextInput
                                style={[s.input, { color: colors.text }]}
                                value={form.total_tpe_amount}
                                onChangeText={v => setField('total_tpe_amount', v)}
                                placeholder="0.00"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                editable={!isView}
                            />
                            <Text style={[s.unitText, { color: colors.textMuted }]}>MAD</Text>
                        </View>
                    </SectionCard>

                    {/* ── Notes ── */}
                    <SectionCard title="NOTES" icon="note-text-outline" colors={colors} scaleSize={scaleSize} scaleFont={scaleFont}>
                        <FieldLabel label="Notes" scaleFont={scaleFont} colors={colors} />
                        <View style={[s.inputRow, { alignItems: 'flex-start', paddingVertical: scaleSize(10) }, isView && { backgroundColor: colors.surface2 }]}>
                            <TextInput
                                style={[s.input, { color: colors.text, height: scaleSize(80), textAlignVertical: 'top' }]}
                                value={form.notes}
                                onChangeText={v => setField('notes', v)}
                                placeholder="Notes optionnelles..."
                                placeholderTextColor={colors.textMuted}
                                multiline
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
                                    <Text style={s.submitText}>{isEdit ? 'Enregistrer les modifications' : 'Créer la vente'}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

// ── Sous-composants ────────────────────────────────────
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
    unitText:       { fontSize: scaleFont(12), fontWeight: '600', marginLeft: scaleSize(6) },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText:     { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default SaleFormScreen;
