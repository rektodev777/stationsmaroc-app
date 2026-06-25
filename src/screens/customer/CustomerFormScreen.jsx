import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../../components/Header';
import FormSection from '../../components/FormSection';
import FormLabel from '../../components/FormLabel';
import ReadOnlyField from '../../components/ReadOnlyField';
import InvoiceModal from '../../components/InvoiceModal';
import { createCustomer, updateCustomer, getCustomerById } from '../../services/customerService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import FormSkeleton from '../../components/FormSkeleton';

// Fonction utilitaire pour formater les nombres
const formatNumber = (value) => {
    if (value === undefined || value === null) return '0.00';
    const num = parseFloat(value);
    if (isNaN(num)) return '0.00';
    return num.toFixed(2);
};

const CustomerFormScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { colors, isTablet } = useAppTheme();

    const { mode = 'create' } = route.params || {};
    const existing = route.params?.customer || null;
    const customerId = route.params?.customerId || existing?.id || null;
    const isEdit = mode === 'edit' || (mode !== 'create' && !!existing);
    const isView = mode === 'view';

    const [form, setForm] = useState({
        name: existing?.name || '',
        email: existing?.email || '',
        phone: existing?.phone || '',
        company: existing?.company || '',
        ice: existing?.ice || '',
        rc: existing?.rc || '',
        if_number: existing?.['if'] || existing?.if_number || '',
        address: existing?.address || '',
        city: existing?.city || '',
        country: existing?.country || 'Maroc',
        subscription: existing?.subscription || 'Basic',
        debit: false,
        amount: '',
        payment_mode: 'espece',
    });

    const [loading, setLoading] = useState(!!customerId && !existing?.name);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [showDebitFields, setShowDebitFields] = useState(false);
    const [showSubscriptionPicker, setShowSubscriptionPicker] = useState(false);
    const [showPaymentPicker, setShowPaymentPicker] = useState(false);
    const [invoiceModalVisible, setInvoiceModalVisible] = useState(false);

    const [customerData, setCustomerData] = useState(null);
    const [transactionsByMonth, setTransactionsByMonth] = useState([]);
    const [debitsByMonth, setDebitsByMonth] = useState([]);
    const [summary, setSummary] = useState({ total_credits: 0, total_debits: 0, balance: 0 });
    const [visibleCreditMonths, setVisibleCreditMonths] = useState(3);
    const [visibleDebitMonths, setVisibleDebitMonths] = useState(3);
    const [expandedCreditMonths, setExpandedCreditMonths] = useState({});
    const [expandedDebitMonths, setExpandedDebitMonths] = useState({});

    const MONTH_PAGE_SIZE = 3;
    const TRANSACTION_PREVIEW_SIZE = 5;

    const SUBSCRIPTION_OPTIONS = [
        { label: 'Basic', value: 'Basic' },
        { label: 'Premium', value: 'Premium' },
        { label: 'VIP', value: 'VIP' },
    ];

    const PAYMENT_OPTIONS = [
        { label: 'Espèce', value: 'espece' },
        { label: 'Chèque', value: 'cheque' },
        { label: 'Virement', value: 'virement' },
    ];

    useEffect(() => {
        if (!customerId || (existing?.name && !isView)) return;

        const loadCustomer = async () => {
            setLoading(true);
            try {
                const data = await getCustomerById(customerId);
                if (data?.customer) {
                    const customer = data.customer;
                    setForm({
                        name: customer.name || '',
                        email: customer.email || '',
                        phone: customer.phone || '',
                        company: customer.company || '',
                        ice: customer.ice || '',
                        rc: customer.rc || '',
                        if_number: customer?.['if'] || customer?.if_number || '',
                        address: customer.address || '',
                        city: customer.city || '',
                        country: customer.country || 'Maroc',
                        subscription: customer.subscription || 'Basic',
                        debit: false,
                        amount: '',
                        payment_mode: 'espece',
                    });

                    if (isView) {
                        setCustomerData(customer);
                        setSummary({
                            total_credits: data.summary?.total_credits || 0,
                            total_debits: data.summary?.total_debits || 0,
                            balance: data.summary?.balance || 0,
                        });
                        setTransactionsByMonth(data.transactions_by_month || []);
                        setDebitsByMonth(data.debits_by_month || []);
                    }
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            } finally {
                setLoading(false);
            }
        };
        loadCustomer();
    }, [customerId, existing, isView]);

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Le nom est requis';
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email invalide';
        if (form.amount && isNaN(Number(form.amount))) e.amount = 'Montant invalide';
        if (form.amount && parseFloat(form.amount) <= 0) e.amount = 'Le montant doit être supérieur à 0';
        if (form.debit && !form.amount) e.amount = 'Le montant est requis';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        setSubmitting(true);
        try {
            const payload = {
                name: form.name.trim(),
                email: form.email || null,
                phone: form.phone || null,
                company: form.company || null,
                ice: form.ice || null,
                rc: form.rc || null,
                if: form.if_number || null,
                address: form.address || null,
                city: form.city || null,
                country: form.country || 'Maroc',
                subscription: form.subscription,
            };

            if (!isEdit && form.debit && form.amount) {
                payload.debit = true;
                payload.amount = parseFloat(form.amount);
                payload.payment_mode = form.payment_mode;
            }

            if (isEdit) {
                await updateCustomer(customerId, payload, navigation);
            } else {
                await createCustomer(payload, navigation);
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

    const getMonthKey = (monthData, idx) => monthData.month || monthData.month_name || String(idx);

    const toggleCreditMonth = (monthKey) => {
        setExpandedCreditMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }));
    };

    const toggleDebitMonth = (monthKey) => {
        setExpandedDebitMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }));
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const FIELDS = [
        { label: 'Nom *', field: 'name', placeholder: 'Nom du client', icon: 'person-outline', kb: 'default' },
        { label: 'Email', field: 'email', placeholder: 'client@email.ma', icon: 'mail-outline', kb: 'email-address' },
        { label: 'Téléphone', field: 'phone', placeholder: '+212 6XX XXX XXX', icon: 'call-outline', kb: 'phone-pad' },
        { label: 'Société', field: 'company', placeholder: 'Nom de la société', icon: 'business-outline', kb: 'default' },
        { label: 'ICE', field: 'ice', placeholder: 'Identifiant Commun de l\'Entreprise', icon: 'document-text-outline', kb: 'default' },
        { label: 'RC', field: 'rc', placeholder: 'Registre de Commerce', icon: 'document-text-outline', kb: 'default' },
        { label: 'IF', field: 'if_number', placeholder: 'Identifiant Fiscal', icon: 'document-text-outline', kb: 'default' },
        { label: 'Adresse', field: 'address', placeholder: 'Adresse complète', icon: 'location-outline', kb: 'default' },
        { label: 'Ville', field: 'city', placeholder: 'Ville', icon: 'location-outline', kb: 'default' },
        { label: 'Pays', field: 'country', placeholder: 'Pays', icon: 'globe-outline', kb: 'default' },
    ];

    if (loading) return (
        <SafeAreaView style={s.container}>
            <Header title="" showBackButton />
            <FormSkeleton />
        </SafeAreaView>
    );

    // Rendu du mode view avec crédits et débits
    if (isView && customerData) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="Détail client" showBackButton />
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="person-outline">
                        {FIELDS.map(({ label, field, icon }) => {
                            const value = form[field];
                            let displayValue = value;
                            if (field === 'if_number' && !value) {
                                displayValue = 'Non renseigné';
                            }
                            return (
                                <View key={field}>
                                    <FormLabel label={label} />
                                    <ReadOnlyField
                                        icon={icon}
                                        value={displayValue || 'Non renseigné'}
                                    />
                                </View>
                            );
                        })}
                        <FormLabel label="Abonnement" />
                        <ReadOnlyField icon="ribbon-outline" value={form.subscription} />
                    </FormSection>

                    {/* Résumé des comptes */}
                    <FormSection title="RÉSUMÉ DES COMPTES" icon="cash-outline">
                        <View style={s.summaryRow}>
                            <View style={[s.summaryItem, { backgroundColor: colors.successSoft }]}>
                                <Text style={[s.summaryLabel, { color: colors.textMuted }]}>Crédit</Text>
                                <Text style={[s.summaryValue, { color: colors.success }]}>
                                    {formatNumber(summary.total_credits)} MAD
                                </Text>
                            </View>
                            <View style={[s.summaryItem, { backgroundColor: colors.dangerSoft }]}>
                                <Text style={[s.summaryLabel, { color: colors.textMuted }]}>Débit</Text>
                                <Text style={[s.summaryValue, { color: colors.danger }]}>
                                    {formatNumber(summary.total_debits)} MAD
                                </Text>
                            </View>
                            <View style={[s.summaryItem, {
                                backgroundColor: summary.balance >= 0 ? colors.successSoft : colors.dangerSoft
                            }]}>
                                <Text style={[s.summaryLabel, { color: colors.textMuted }]}>Solde</Text>
                                <Text style={[s.summaryValue, {
                                    color: summary.balance >= 0 ? colors.success : colors.danger
                                }]}>
                                    {formatNumber(summary.balance)} MAD
                                </Text>
                            </View>
                        </View>
                    </FormSection>

                    {/* crédits par mois */}
                    {transactionsByMonth.length > 0 && (
                        <FormSection title="Crédits" icon="trending-up-outline">
                            {transactionsByMonth.slice(0, visibleCreditMonths).map((monthData, idx) => {
                                const monthKey = getMonthKey(monthData, idx);
                                const rows = monthData.transactions || [];
                                const isExpanded = !!expandedCreditMonths[monthKey];
                                const visibleRows = isExpanded ? rows : rows.slice(0, TRANSACTION_PREVIEW_SIZE);
                                const hiddenCount = Math.max(rows.length - visibleRows.length, 0);

                                return (
                                    <View key={monthKey} style={[s.monthSection, { borderColor: colors.border }]}>
                                        <View style={s.monthHeader}>
                                            <View>
                                                <Text style={[s.monthTitle, { color: colors.primary }]}>
                                                    {monthData.month_name || 'Mois inconnu'}
                                                </Text>
                                                <Text style={[s.monthCount, { color: colors.textMuted }]}>
                                                    {rows.length} crédit{rows.length > 1 ? 's' : ''}
                                                </Text>
                                            </View>
                                            <Text style={[s.monthHeaderAmount, { color: colors.success }]}>+{formatNumber(monthData.month_total)} MAD</Text>
                                        </View>

                                        {visibleRows.map((t, tIdx) => (
                                            <View key={t.id || tIdx} style={[s.transactionRow, { borderBottomColor: colors.border }]}>
                                                <View style={s.transactionLeft}>
                                                    <Text style={[s.transactionDate, { color: colors.textMuted }]}>
                                                        {t.date || 'N/A'}
                                                    </Text>
                                                    <Text style={[s.transactionUser, { color: colors.text }]} numberOfLines={1}>
                                                        {t.user?.name || 'N/A'}
                                                    </Text>
                                                </View>
                                                <View style={s.transactionRight}>
                                                    <Text style={[s.transactionAmount, { color: colors.success }]}>
                                                        +{formatNumber(t.amount)} MAD
                                                    </Text>
                                                    <View style={[s.paymentBadge, { backgroundColor: colors.primarySoft }]}>
                                                        <Text style={[s.paymentBadgeText, { color: colors.primary }]}>
                                                            {t.payment_mode === 'espece' ? 'Espèce' :
                                                                t.payment_mode === 'cheque' ? 'Chèque' :
                                                                    t.payment_mode === 'virement' ? 'Virement' : (t.payment_mode || 'N/A')}
                                                        </Text>
                                                    </View>
                                                </View>
                                            </View>
                                        ))}

                                        {rows.length > TRANSACTION_PREVIEW_SIZE && (
                                            <TouchableOpacity style={s.inlineMoreBtn} onPress={() => toggleCreditMonth(monthKey)}>
                                                <Text style={[s.inlineMoreText, { color: colors.primary }]}>
                                                    {isExpanded ? 'Réduire' : `Afficher ${hiddenCount} crédit${hiddenCount > 1 ? 's' : ''} de plus`}
                                                </Text>
                                                <Ionicons name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'} size={scaleSize(15)} color={colors.primary} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })}

                            {transactionsByMonth.length > visibleCreditMonths && (
                                <TouchableOpacity style={[s.sectionMoreBtn, { borderColor: colors.primary }]} onPress={() => setVisibleCreditMonths(prev => prev + MONTH_PAGE_SIZE)}>
                                    <Text style={[s.sectionMoreText, { color: colors.primary }]}>Afficher plus de mois</Text>
                                    <Ionicons name="chevron-down-outline" size={scaleSize(16)} color={colors.primary} />
                                </TouchableOpacity>
                            )}
                        </FormSection>
                    )}

                    {/* Débits par mois */}
                    {debitsByMonth.length > 0 && (
                        <FormSection title="Débits" icon="trending-down-outline">
                            {debitsByMonth.slice(0, visibleDebitMonths).map((monthData, idx) => {
                                const monthKey = getMonthKey(monthData, idx);
                                const rows = monthData.debits || [];
                                const isExpanded = !!expandedDebitMonths[monthKey];
                                const visibleRows = isExpanded ? rows : rows.slice(0, TRANSACTION_PREVIEW_SIZE);
                                const hiddenCount = Math.max(rows.length - visibleRows.length, 0);

                                return (
                                    <View key={monthKey} style={[s.monthSection, { borderColor: colors.border }]}>
                                        <View style={s.monthHeader}>
                                            <View>
                                                <Text style={[s.monthTitle, { color: colors.danger }]}>
                                                    {monthData.month_name || 'Mois inconnu'}
                                                </Text>
                                                <Text style={[s.monthCount, { color: colors.textMuted }]}>
                                                    {rows.length} débits{rows.length > 1 ? 's' : ''}
                                                </Text>
                                            </View>
                                            <Text style={[s.monthHeaderAmount, { color: colors.danger }]}>-{formatNumber(monthData.month_total)} MAD</Text>
                                        </View>

                                        {visibleRows.map((d, dIdx) => (
                                            <View key={d.id || dIdx} style={[s.transactionRow, { borderBottomColor: colors.border }]}>
                                                <View style={s.transactionLeft}>
                                                    <Text style={[s.transactionDate, { color: colors.textMuted }]}>
                                                        {d.sale_date || 'N/A'}
                                                    </Text>
                                                    <Text style={[s.transactionUser, { color: colors.text }]} numberOfLines={1}>
                                                        {d.balance_detail?.user?.name || 'N/A'}
                                                    </Text>
                                                </View>
                                                <View style={s.transactionRight}>
                                                    <Text style={[s.transactionAmount, { color: colors.danger }]}>
                                                        -{formatNumber(d.amount)} MAD
                                                    </Text>
                                                    <View style={[s.paymentBadge, { backgroundColor: colors.dangerSoft }]}>
                                                        <Text style={[s.paymentBadgeText, { color: colors.danger }]}>Bon de carburant</Text>
                                                    </View>
                                                </View>
                                            </View>
                                        ))}

                                        {rows.length > TRANSACTION_PREVIEW_SIZE && (
                                            <TouchableOpacity style={s.inlineMoreBtn} onPress={() => toggleDebitMonth(monthKey)}>
                                                <Text style={[s.inlineMoreText, { color: colors.danger }]}>
                                                    {isExpanded ? 'Réduire' : `Afficher ${hiddenCount} débit${hiddenCount > 1 ? 's' : ''} de plus`}
                                                </Text>
                                                <Ionicons name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'} size={scaleSize(15)} color={colors.danger} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })}

                            {debitsByMonth.length > visibleDebitMonths && (
                                <TouchableOpacity style={[s.sectionMoreBtn, { borderColor: colors.danger }]} onPress={() => setVisibleDebitMonths(prev => prev + MONTH_PAGE_SIZE)}>
                                    <Text style={[s.sectionMoreText, { color: colors.danger }]}>Afficher plus de mois</Text>
                                    <Ionicons name="chevron-down-outline" size={scaleSize(16)} color={colors.danger} />
                                </TouchableOpacity>
                            )}
                        </FormSection>
                    )}

                    {/* Actions : Retour et Facture */}
                    <View style={s.viewActions}>
                        <TouchableOpacity
                            style={[s.submitBtn, { backgroundColor: colors.primary, flex: 1 }]}
                            onPress={() => navigation.goBack()}
                        >
                            <Text style={s.submitText}>Retour</Text>
                        </TouchableOpacity>

                        {customerData && (
                            <TouchableOpacity
                                style={[s.submitBtn, { backgroundColor: colors.success, flex: 1 }]}
                                onPress={() => setInvoiceModalVisible(true)}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) }}>
                                    <Ionicons name="document-text-outline" size={scaleSize(20)} color="#fff" />
                                    <Text style={s.submitText}>Facture</Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>
                </ScrollView>

                {/* Modal Facture */}
                <InvoiceModal
                    visible={invoiceModalVisible}
                    onClose={() => setInvoiceModalVisible(false)}
                    customerId={customerId}
                    customerName={customerData?.name}
                />
            </SafeAreaView>
        );
    }

    // Rendu du formulaire (création / édition)
    return (
        <SafeAreaView style={s.container}>
            <Header title={isEdit ? 'Modifier client' : 'Nouveau client'} showBackButton />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ padding: scaleSize(16), paddingBottom: scaleSize(60) }}
                >
                    <FormSection title="INFORMATIONS" icon="person-outline">
                        {FIELDS.map(({ label, field, placeholder, icon, kb }) => (
                            <View key={field}>
                                <FormLabel label={label} error={errors[field]} />
                                <View style={[s.inputRow, errors[field] && s.inputErr]}>
                                    <View style={s.inputIcon}>
                                        <Ionicons name={icon} size={scaleSize(17)} color={errors[field] ? colors.danger : colors.primary} />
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
                            </View>
                        ))}

                        {/* Abonnement */}
                        <FormLabel label="Abonnement" />
                        <TouchableOpacity
                            style={[s.pickerBtn, { marginBottom: scaleSize(14) }]}
                            onPress={() => setShowSubscriptionPicker(!showSubscriptionPicker)}
                        >
                            <Ionicons name="ribbon-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                            <Text style={[s.pickerBtnText, { color: form.subscription ? colors.text : colors.textMuted }]}>
                                {form.subscription || 'Sélectionnez un abonnement'}
                            </Text>
                            <Ionicons name={showSubscriptionPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                        </TouchableOpacity>
                        {showSubscriptionPicker && (
                            <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                {SUBSCRIPTION_OPTIONS.map(opt => (
                                    <TouchableOpacity
                                        key={opt.value}
                                        style={[s.dropdownItem, form.subscription === opt.value && { backgroundColor: colors.primary + '12' }]}
                                        onPress={() => {
                                            setField('subscription', opt.value);
                                            setShowSubscriptionPicker(false);
                                        }}
                                    >
                                        <View style={s.radioRow}>
                                            <View style={[s.radioOuter, form.subscription === opt.value && { borderColor: colors.primary }]}>
                                                {form.subscription === opt.value && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                            </View>
                                            <Text style={[s.dropdownText, { color: form.subscription === opt.value ? colors.primary : colors.text }]}>
                                                {opt.label}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </FormSection>

                    {/* Débit initial - uniquement en création */}
                    {!isEdit && (
                        <FormSection title="DÉBIT INITIAL" icon="cash-outline">
                            <View style={s.switchRow}>
                                <Text style={{ fontSize: scaleFont(14), color: colors.text }}>
                                    Ajouter un débit (Solde −)
                                </Text>
                                <Switch
                                    value={form.debit}
                                    onValueChange={v => {
                                        setField('debit', v);
                                        setShowDebitFields(v);
                                        if (!v) {
                                            setField('amount', '');
                                            setField('payment_mode', 'espece');
                                        }
                                    }}
                                    trackColor={{ false: colors.border, true: colors.primary + '60' }}
                                    thumbColor={form.debit ? colors.primary : colors.textMuted}
                                />
                            </View>

                            {showDebitFields && (
                                <>
                                    <View style={{ height: scaleSize(10) }} />

                                    <FormLabel label="Montant *" error={errors.amount} />
                                    <View style={[s.inputRow, errors.amount && s.inputErr]}>
                                        <View style={s.inputIcon}>
                                            <Ionicons name="cash-outline" size={scaleSize(17)} color={errors.amount ? colors.danger : colors.primary} />
                                        </View>
                                        <TextInput
                                            style={[s.input, { color: colors.text }]}
                                            placeholder="Montant de débit..."
                                            placeholderTextColor={colors.textMuted}
                                            value={form.amount}
                                            onChangeText={v => setField('amount', v)}
                                            keyboardType="decimal-pad"
                                        />
                                        <Text style={[s.currencyLabel, { color: colors.textMuted }]}>MAD</Text>
                                    </View>
                                    {errors.amount ? (
                                        <View style={s.errRow}>
                                            <Ionicons name="alert-circle-outline" size={scaleSize(13)} color={colors.danger} />
                                            <Text style={s.errTxt}>{errors.amount}</Text>
                                        </View>
                                    ) : null}

                                    <FormLabel label="Mode de paiement *" />
                                    <TouchableOpacity
                                        style={[s.pickerBtn, { marginBottom: scaleSize(14) }]}
                                        onPress={() => setShowPaymentPicker(!showPaymentPicker)}
                                    >
                                        <Ionicons name="card-outline" size={scaleSize(16)} color={colors.primary} style={{ marginRight: scaleSize(8) }} />
                                        <Text style={[s.pickerBtnText, { color: form.payment_mode ? colors.text : colors.textMuted }]}>
                                            {PAYMENT_OPTIONS.find(p => p.value === form.payment_mode)?.label || 'Sélectionnez un mode de paiement'}
                                        </Text>
                                        <Ionicons name={showPaymentPicker ? 'chevron-up' : 'chevron-down'} size={scaleSize(16)} color={colors.textMuted} />
                                    </TouchableOpacity>
                                    {showPaymentPicker && (
                                        <View style={[s.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                            {PAYMENT_OPTIONS.map(opt => (
                                                <TouchableOpacity
                                                    key={opt.value}
                                                    style={[s.dropdownItem, form.payment_mode === opt.value && { backgroundColor: colors.primary + '12' }]}
                                                    onPress={() => {
                                                        setField('payment_mode', opt.value);
                                                        setShowPaymentPicker(false);
                                                    }}
                                                >
                                                    <View style={s.radioRow}>
                                                        <View style={[s.radioOuter, form.payment_mode === opt.value && { borderColor: colors.primary }]}>
                                                            {form.payment_mode === opt.value && <View style={[s.radioInner, { backgroundColor: colors.primary }]} />}
                                                        </View>
                                                        <Text style={[s.dropdownText, { color: form.payment_mode === opt.value ? colors.primary : colors.text }]}>
                                                            {opt.label}
                                                        </Text>
                                                    </View>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    )}
                                </>
                            )}
                        </FormSection>
                    )}

                    <TouchableOpacity
                        style={[s.submitBtn, { backgroundColor: colors.primary }, submitting && { opacity: 0.7 }]}
                        onPress={handleSubmit}
                        disabled={submitting}
                        activeOpacity={0.85}
                    >
                        {submitting ? <ActivityIndicator color="#fff" /> : (
                            <View style={s.btnRow}>
                                <Ionicons name={isEdit ? 'save-outline' : 'checkmark-circle-outline'} size={scaleSize(20)} color="#fff" />
                                <Text style={s.submitText}>{isEdit ? 'Enregistrer' : 'Créer le client'}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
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
        overflow: 'hidden', marginBottom: scaleSize(14),
    },
    inputErr: { borderColor: colors.danger },
    inputIcon: {
        width: scaleSize(46), height: scaleSize(50),
        justifyContent: 'center', alignItems: 'center',
        borderRightWidth: 1, borderRightColor: colors.border,
        backgroundColor: colors.primarySoft,
    },
    input: { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
    errRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4), marginBottom: scaleSize(8) },
    errTxt: { fontSize: scaleFont(12), color: colors.danger, flex: 1 },
    currencyLabel: { fontSize: scaleFont(13), fontWeight: '600', marginRight: scaleSize(12) },
    pickerBtn: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13),
        marginBottom: scaleSize(14),
    },
    pickerBtnText: { flex: 1, fontSize: scaleFont(14) },
    dropdown: {
        borderRadius: scaleSize(12), borderWidth: 1,
        marginBottom: scaleSize(14), overflow: 'hidden', maxHeight: scaleSize(200),
    },
    dropdownItem: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    dropdownText: { fontSize: scaleFont(14) },
    radioRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10) },
    radioOuter: {
        width: scaleSize(20), height: scaleSize(20), borderRadius: scaleSize(10),
        borderWidth: 2, borderColor: colors.border,
        justifyContent: 'center', alignItems: 'center',
    },
    radioInner: { width: scaleSize(10), height: scaleSize(10), borderRadius: scaleSize(5) },
    switchRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(10),
        marginBottom: scaleSize(14),
    },
    submitBtn: {
        borderRadius: scaleSize(14), paddingVertical: scaleSize(16),
        alignItems: 'center', justifyContent: 'center',
        marginTop: scaleSize(6),
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
    submitText: { color: '#fff', fontSize: scaleFont(16), fontWeight: '700' },

    // Styles pour le mode view - centrés
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: scaleSize(10),
        marginBottom: scaleSize(14),
    },
    summaryItem: {
        flex: 1,
        maxWidth: isTablet ? scaleSize(200) : undefined,
        borderRadius: scaleSize(12),
        padding: scaleSize(14),
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: scaleFont(11),
        fontWeight: '500',
        marginBottom: scaleSize(4),
    },
    summaryValue: {
        fontSize: scaleFont(16),
        fontWeight: '700',
    },
    monthSection: {
        borderWidth: 1,
        borderRadius: scaleSize(10),
        padding: scaleSize(12),
        marginBottom: scaleSize(10),
    },
    monthHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: scaleSize(10),
        marginBottom: scaleSize(8),
    },
    monthTitle: {
        fontSize: scaleFont(14),
        fontWeight: '700',
    },
    monthCount: {
        fontSize: scaleFont(11),
        marginTop: scaleSize(2),
    },
    monthHeaderAmount: {
        fontSize: scaleFont(13),
        fontWeight: '800',
        textAlign: 'right',
        flexShrink: 0,
    },
    transactionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: scaleSize(6),
        borderBottomWidth: 1,
    },
    transactionLeft: {
        flex: 1,
    },
    transactionDate: {
        fontSize: scaleFont(11),
    },
    transactionUser: {
        fontSize: scaleFont(12),
        fontWeight: '500',
    },
    transactionRight: {
        alignItems: 'flex-end',
    },
    transactionAmount: {
        fontSize: scaleFont(13),
        fontWeight: '600',
    },
    paymentBadge: {
        borderRadius: scaleSize(4),
        paddingHorizontal: scaleSize(6),
        paddingVertical: scaleSize(2),
        marginTop: scaleSize(2),
    },
    paymentBadgeText: {
        fontSize: scaleFont(10),
        fontWeight: '600',
    },
    monthTotal: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: scaleSize(8),
        marginTop: scaleSize(6),
        borderTopWidth: 1,
    },
    monthTotalLabel: {
        fontSize: scaleFont(12),
        fontWeight: '600',
    },
    monthTotalValue: {
        fontSize: scaleFont(13),
        fontWeight: '700',
    },
    inlineMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scaleSize(4),
        paddingTop: scaleSize(10),
    },
    inlineMoreText: {
        fontSize: scaleFont(12),
        fontWeight: '700',
    },
    sectionMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scaleSize(6),
        borderWidth: 1,
        borderRadius: scaleSize(12),
        paddingVertical: scaleSize(11),
        marginTop: scaleSize(2),
        marginBottom: scaleSize(8),
    },
    sectionMoreText: {
        fontSize: scaleFont(13),
        fontWeight: '800',
    },
    viewActions: {
        flexDirection: 'row',
        gap: scaleSize(10),
        marginTop: scaleSize(6),
    },
});

export default CustomerFormScreen;