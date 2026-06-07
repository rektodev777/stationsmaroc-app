import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import { createProduct, updateProduct } from '../../services/productService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const ProductFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors } = useAppTheme();

    const existing = route.params?.product || null;
    const isEdit = !!existing;

    const [form, setForm] = useState({
        name: existing?.name || '',
        description: existing?.description || '',
        price: existing?.price?.toString() || '',
        unit: existing?.unit || '',
        category_id: existing?.category_id?.toString() || '',
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom est requis';
        if (!form.price || isNaN(Number(form.price))) e.price = 'Prix invalide';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const payload = { ...form, price: parseFloat(form.price), category_id: form.category_id ? parseInt(form.category_id) : null };
            if (isEdit) await updateProduct(existing.id, payload, navigation);
            else await createProduct(payload, navigation);
            navigation.goBack();
        } catch (e) {
            Alert.alert('Erreur', e.message);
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
        { label: 'Nom *', field: 'name', placeholder: 'Nom du produit', icon: 'cube-outline', kb: 'default', multiline: false },
        { label: 'Description', field: 'description', placeholder: 'Description...', icon: 'document-text-outline', kb: 'default', multiline: true },
        { label: 'Prix (MAD) *', field: 'price', placeholder: '0.00', icon: 'pricetag-outline', kb: 'decimal-pad', multiline: false },
        { label: 'Unité', field: 'unit', placeholder: 'ex: litre, kg, pièce...', icon: 'scale-outline', kb: 'default', multiline: false },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <Header title={isEdit ? 'Modifier produit' : 'Nouveau produit'} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}>
                    <FormSection title="INFORMATIONS" icon="cube-outline">
                        {FIELDS.map(({ label, field, placeholder, icon, kb, multiline }, idx) => (
                            <View key={field}>
                                <FormLabel label={label} error={errors[field]} />
                                <View style={[styles.inputRow, errors[field] && styles.inputError, multiline && { alignItems: 'flex-start', paddingVertical: scaleSize(10) }]}>
                                    <Ionicons name={icon} size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8), marginTop: multiline ? scaleSize(2) : 0 }} />
                                    <TextInput
                                        style={[styles.input, multiline && { height: scaleSize(80), textAlignVertical: 'top' }, { color: colors.text }]}
                                        placeholder={placeholder}
                                        placeholderTextColor={colors.textMuted}
                                        value={form[field]}
                                        onChangeText={v => setField(field, v)}
                                        keyboardType={kb}
                                        multiline={multiline}
                                        autoCapitalize="sentences"
                                    />
                                </View>
                                {errors[field] ? <Text style={styles.errorText}>{errors[field]}</Text> : null}
                                {idx < FIELDS.length - 1 ? <View style={{ height: scaleSize(14) }} /> : null}
                            </View>
                        ))}
                    </FormSection>

                    <TouchableOpacity
                        style={[styles.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
                        onPress={handleSubmit} disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                <Ionicons name={isEdit ? 'checkmark' : 'add'} size={scaleSize(18)} color="#fff" />
                                <Text style={styles.submitText}>{isEdit ? 'Enregistrer' : 'Créer le produit'}</Text>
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
    submitBtn: { borderRadius: scaleSize(14), paddingVertical: scaleSize(16), alignItems: 'center', marginTop: scaleSize(8), marginBottom: scaleSize(30) },
    submitText: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700' },
});

export default ProductFormScreen;
