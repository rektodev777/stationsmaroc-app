import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPartner, createPartner, updatePartner } from '../../services/partnerService';
import { apiClient } from '../../services/authService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';

const PartnersFormScreen = () => {
    const navigation = useNavigation();
    const route      = useRoute();
    const { partnerId, mode = 'create' } = route.params || {};
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { colors, isTablet } = useAppTheme();

    const [form,      setForm]      = useState({
        name: '', station_id: null, active: true,
        date_debut_licence: '', date_fin_licence: '',
        ice: '', rc: '', if_number: '',
        address: '', phone: '', city: '', email: '', country: '',
        subscription: '',
    });
    const [errors,    setErrors]    = useState({});
    const [loading,   setLoading]   = useState(false);
    const [submitting,setSubmitting]= useState(false);

    const [stations,       setStations]       = useState([]);
    const [showStationPicker, setShowStationPicker] = useState(false);
    const [stationsLoading,  setStationsLoading]  = useState(false);

    const setField = (key, val) => {
        setForm(p => ({ ...p, [key]: val }));
        if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
    };

    useEffect(() => {
        const init = async () => {
            if (!partnerId) return;
            setLoading(true);
            try {
                const result = await getPartner(partnerId);
                const p = result?.partner || result;
                setForm({
                    name:               p.name || '',
                    station_id:         p.station_id || null,
                    active:             p.active !== undefined ? p.active : true,
                    date_debut_licence: p.date_debut_licence || '',
                    date_fin_licence:   p.date_fin_licence || '',
                    ice:                p.ice || '',
                    rc:                 p.rc || '',
                    if_number:          p.if_number || '',
                    address:            p.address || '',
                    phone:              p.phone || '',
                    city:               p.city || '',
                    email:              p.email || '',
                    country:            p.country || '',
                    subscription:       p.subscription || '',
                });
            } catch (e) {
                Alert.alert('Erreur', e.message || 'Partenaire introuvable');
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [partnerId]);

    useEffect(() => {
        const fetchStations = async () => {
            setStationsLoading(true);
            try {
                const res = await apiClient.get('/stations');
                const list = res.data?.data || res.data || [];
                setStations(Array.isArray(list) ? list : []);
            } catch {
                setStations([]);
            } finally {
                setStationsLoading(false);
            }
        };
        fetchStations();
    }, []);

    const selectedStation = stations.find(s => s.id === form.station_id);

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Nom requis';
        if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email invalide';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = { ...form, active: form.active ? '1' : '0' };
            let result;
            if (isEdit || partnerId) result = await updatePartner(partnerId, payload);
            else                     result = await createPartner(payload);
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
                title={isView ? 'Détail partenaire' : isEdit ? 'Modifier partenaire' : 'Nouveau partenaire'}
                showBackButton
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >

                    <FormSection title="INFORMATIONS GÉNÉRALES" icon="people-outline">
                        <FormLabel label="Nom *" error={errors.name} />
                        {isView ? (
                            <ReadOnlyField icon="person-outline" value={form.name} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="person-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.name}
                                    onChangeText={v => setField('name', v)}
                                    placeholder="Nom du partenaire"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="Actif" />
                        <View style={s.switchRow}>
                            {isView ? (
                                <View style={[s.statusBadge, { backgroundColor: form.active ? colors.successSoft : colors.dangerSoft }]}>
                                    <View style={[s.statusDot, { backgroundColor: form.active ? colors.success : colors.danger }]} />
                                    <Text style={[s.statusTxt, { color: form.active ? colors.success : colors.danger }]}>
                                        {form.active ? 'Actif' : 'Inactif'}
                                    </Text>
                                </View>
                            ) : (
                                <>
                                    <Text style={[s.switchLabel, { color: colors.text }]}>
                                        {form.active ? 'Actif' : 'Inactif'}
                                    </Text>
                                    <Switch
                                        value={form.active}
                                        onValueChange={v => setField('active', v)}
                                        trackColor={{ false: colors.border, true: colors.primary + '60' }}
                                        thumbColor={form.active ? colors.primary : colors.textMuted}
                                    />
                                </>
                            )}
                        </View>

                        <FormLabel label="Station" />
                        {isView ? (
                            <ReadOnlyField icon="business-outline" value={selectedStation?.name || form.station_id?.toString() || 'Non définie'} />
                        ) : (
                            <>
                                <TouchableOpacity
                                    style={[s.pickerBtn, { borderColor: colors.border }]}
                                    onPress={() => setShowStationPicker(!showStationPicker)}
                                >
                                    <Ionicons name="business-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                    <Text style={[s.pickerBtnText, { color: selectedStation ? colors.text : colors.textMuted }]}>
                                        {stationsLoading
                                            ? 'Chargement...'
                                            : selectedStation
                                                ? selectedStation.name
                                                : 'Sélectionner une station'}
                                    </Text>
                                    <Ionicons name={showStationPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                                {showStationPicker && (
                                    <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        {stations.length === 0 ? (
                                            <View style={s.dropdownItem}>
                                                <Text style={[s.dropdownText, { color: colors.textMuted }]}>Aucune station disponible</Text>
                                            </View>
                                        ) : (
                                            stations.map(st => (
                                                <TouchableOpacity
                                                    key={st.id}
                                                    style={[s.dropdownItem, form.station_id === st.id && { backgroundColor: colors.primary + '12' }]}
                                                    onPress={() => { setField('station_id', st.id); setShowStationPicker(false); }}
                                                >
                                                    <Text style={[s.dropdownText, { color: form.station_id === st.id ? colors.primary : colors.text }]}>
                                                        {st.name}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))
                                        )}
                                    </View>
                                )}
                            </>
                        )}
                    </FormSection>

                    <FormSection title="LICENCE" icon="document-text-outline">
                        <FormLabel label="Date début licence" />
                        {isView ? (
                            <ReadOnlyField icon="calendar-outline" value={form.date_debut_licence || 'Non renseignée'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.date_debut_licence}
                                    onChangeText={v => setField('date_debut_licence', v)}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="Date fin licence" />
                        {isView ? (
                            <ReadOnlyField icon="calendar-outline" value={form.date_fin_licence || 'Non renseignée'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="calendar-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.date_fin_licence}
                                    onChangeText={v => setField('date_fin_licence', v)}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="Abonnement" />
                        {isView ? (
                            <ReadOnlyField icon="pricetag-outline" value={form.subscription || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="pricetag-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.subscription}
                                    onChangeText={v => setField('subscription', v)}
                                    placeholder="Type d'abonnement"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}
                    </FormSection>

                    <FormSection title="IDENTIFICATION FISCALE" icon="receipt-outline">
                        <FormLabel label="ICE" />
                        {isView ? (
                            <ReadOnlyField icon="receipt-outline" value={form.ice || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="receipt-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.ice}
                                    onChangeText={v => setField('ice', v)}
                                    placeholder="ICE"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="RC" />
                        {isView ? (
                            <ReadOnlyField icon="receipt-outline" value={form.rc || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="receipt-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.rc}
                                    onChangeText={v => setField('rc', v)}
                                    placeholder="RC"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="IF" />
                        {isView ? (
                            <ReadOnlyField icon="receipt-outline" value={form.if_number || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="receipt-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.if_number}
                                    onChangeText={v => setField('if_number', v)}
                                    placeholder="IF"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}
                    </FormSection>

                    <FormSection title="COORDONNÉES" icon="location-outline">
                        <FormLabel label="Adresse" />
                        {isView ? (
                            <ReadOnlyField icon="location-outline" value={form.address || 'Non renseignée'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="location-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.address}
                                    onChangeText={v => setField('address', v)}
                                    placeholder="Adresse"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="Téléphone" />
                        {isView ? (
                            <ReadOnlyField icon="call-outline" value={form.phone || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="call-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.phone}
                                    onChangeText={v => setField('phone', v)}
                                    placeholder="Téléphone"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        )}

                        <FormLabel label="Ville" />
                        {isView ? (
                            <ReadOnlyField icon="location-outline" value={form.city || 'Non renseignée'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="location-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.city}
                                    onChangeText={v => setField('city', v)}
                                    placeholder="Ville"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <FormLabel label="Email" error={errors.email} />
                        {isView ? (
                            <ReadOnlyField icon="mail-outline" value={form.email || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="mail-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.email}
                                    onChangeText={v => setField('email', v)}
                                    placeholder="Email"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>
                        )}

                        <FormLabel label="Pays" />
                        {isView ? (
                            <ReadOnlyField icon="globe-outline" value={form.country || 'Non renseigné'} />
                        ) : (
                            <View style={[s.inputRow]}>
                                <Ionicons name="globe-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    value={form.country}
                                    onChangeText={v => setField('country', v)}
                                    placeholder="Pays"
                                    placeholderTextColor={colors.textMuted}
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
    loader:        { flex: 1, justifyContent: 'center', alignItems: 'center' },
    inputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
        marginBottom: scaleSize(14),
    },
    input:          { flex: 1, fontSize: scaleFont(14) },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    pickerBtnText:  { flex: 1, fontSize: scaleFont(14) },
    dropdown: {
        borderRadius: scaleSize(12), borderWidth: 1,
        marginBottom: scaleSize(14), overflow: 'hidden', maxHeight: scaleSize(200),
    },
    dropdownItem: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    dropdownText:   { fontSize: scaleFont(14) },
    switchRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
        marginBottom: scaleSize(14),
    },
    switchLabel:    { fontSize: scaleFont(14), fontWeight: '500' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(5), borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(5) },
    statusDot:   { width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },
    statusTxt:   { fontSize: scaleFont(13), fontWeight: '600' },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },
});

export default PartnersFormScreen;
