import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert,  } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import { createProduct, updateProduct } from '../../services/productService';
import { useAppTheme, scaleSize } from '../../theme/theme';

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

    const styles = makeStyles(colors, scaleSize);

    const Field = ({ label, field, placeholder, keyboardType = 'default', icon, multiline = false }) => (
        <View style={styles.fieldGroup}>
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.inputRow, errors[field] && styles.inputError, multiline && { alignItems: 'flex-start', paddingVertical: scaleSize(10) }]}>
                <Ionicons name={icon} size={scaleSize(18)} color={colors.primary} style={{ marginRight: scaleSize(8), marginTop: multiline ? scaleSize(2) : 0 }} />
                <TextInput
                    style={[styles.input, multiline && { height: scaleSize(80), textAlignVertical: 'top' }]}
                    placeholder={placeholder}
                    placeholderTextColor={colors.textMuted}
                    value={form[field]}
                    onChangeText={(v) => { setForm(p => ({ ...p, [field]: v })); if (errors[field]) setErrors(p => ({ ...p, [field]: null })); }}
                    keyboardType={keyboardType}
                    multiline={multiline}
                    autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
                />
            </View>
            {errors[field] ? <Text style={styles.errorText}>{errors[field]}</Text> : null}
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <Header title={isEdit ? 'Modifier produit' : 'Nouveau produit'} />
            <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
                <Field label="Nom *" field="name" placeholder="Nom du produit" icon="cube-outline" />
                <Field label="Description" field="description" placeholder="Description..." icon="document-text-outline" multiline />
                <Field label="Prix (MAD) *" field="price" placeholder="0.00" icon="pricetag-outline" keyboardType="decimal-pad" />
                <Field label="Unité" field="unit" placeholder="ex: litre, kg, pièce..." icon="scale-outline" />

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
    submitBtn: { borderRadius: scaleSize(12), paddingVertical: scaleSize(16), alignItems: 'center', marginTop: scaleSize(8), marginBottom: scaleSize(30) },
    submitText: { color: '#fff', fontSize: scaleSize(16), fontWeight: '700' },
});

export default ProductFormScreen;