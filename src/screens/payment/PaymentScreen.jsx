import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl, Alert, StyleSheet,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getPayments, deletePayment } from '../../services/paymentService';
import { useAuth } from '../../context/AuthContext';
import { PAYMENT_MODES } from '../../constants';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import ListSkeleton from '../../components/ListSkeleton';

const PAYMENT_MODE_ICONS = {
    espece:  { icon: 'cash-outline', color: '#059669' },
    cheque:  { icon: 'document-text-outline', color: '#D97706' },
    virement:{ icon: 'swap-horizontal-outline', color: '#1A56DB' },
};

const PaymentScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [payments,       setPayments]       = useState([]);
    const [loading,        setLoading]        = useState(true);
    const [refreshing,     setRefreshing]     = useState(false);
    const [searchText,     setSearchText]     = useState('');
    const [selectedItem,   setSelectedItem]   = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteItem,     setDeleteItem]     = useState(null);

    const canManage = hasPermission('purchase-payments');

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getPayments(navigation);
            const sorted = (data || []).sort((a, b) => new Date(b.payment_date || b.date) - new Date(a.payment_date || a.date));
            setPayments(sorted);
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() =>
        payments.filter(p => {
            const supplierName = (p.supplier && p.supplier.name) || '';
            const amount = parseFloat(p.amount || 0).toFixed(2);
            return supplierName.toLowerCase().includes(searchText.toLowerCase()) ||
                amount.toLowerCase().includes(searchText.toLowerCase());
        }), [payments, searchText]);

    const totalAmount = useMemo(() =>
        payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0), [payments]);

    const goToForm = (mode, payment) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('PaymentForm', { mode, paymentId: payment ? payment.id : null });
    };

    const openOptions = (item) => {
        setSelectedItem(item);
        setOptionsVisible(true);
    };

    const handleDelete = async () => {
        try {
            await deletePayment(deleteItem.id, navigation);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const handleDeleteRequest = (item) => {
        setOptionsVisible(false);
        setDeleteItem(item);
    };

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const formatDate = (d) => {
        const date = new Date(d);
        return date.getDate().toString().padStart(2,'0') + '/' +
               (date.getMonth()+1).toString().padStart(2,'0') + '/' +
               date.getFullYear();
    };

    const getPaymentMode = (value) => PAYMENT_MODES.find(m => m.value === value) || { value, label: value };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const supplierName = (item.supplier && item.supplier.name) || 'Fournisseur inconnu';
        const modeConfig = PAYMENT_MODE_ICONS[item.payment_mode] || { icon: 'cash-outline', color: colors.textMuted };
        const modeLabel = getPaymentMode(item.payment_mode);

        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
            >
                <View style={[s.cardAccent, { backgroundColor: modeConfig.color }]} />

                <View style={s.cardBody}>
                    <View style={s.cardRow}>
                        <View style={[s.supplierAvatar, { backgroundColor: colors.primary + '18' }]}>
                            <Text style={[s.supplierLetter, { color: colors.primary }]}>
                                {supplierName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.supplierName} numberOfLines={1}>{supplierName}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[s.amount, { color: colors.primary }]}>
                                {fmt(item.amount)}
                            </Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                    </View>

                    <View style={[s.cardRow, { marginTop: scaleSize(6), flexWrap: 'wrap', gap: scaleSize(4) }]}>
                        {item.supplier?.partner?.name ? (
                            <View style={[s.tag, { backgroundColor: colors.primary + '20' }]}>
                                <Ionicons name="business-outline" size={scaleSize(12)} color={colors.primary} />
                                <Text style={[s.tagText, { color: colors.primary }]}>{item.supplier.partner.name}</Text>
                            </View>
                        ) : null}
                        {item.user?.name ? (
                            <View style={[s.tag, { backgroundColor: colors.primary + '12' }]}>
                                <Ionicons name="person-outline" size={scaleSize(12)} color={colors.primary} />
                                <Text style={[s.tagText, { color: colors.primary }]}>{item.user.name}</Text>
                            </View>
                        ) : null}
                        <View style={[s.tag, { backgroundColor: (item.status === 'paid' ? '#059669' : '#D97706') + '20' }]}>
                            <Text style={[s.tagText, { color: item.status === 'paid' ? '#059669' : '#D97706' }]}>
                                {item.status === 'paid' ? 'Payé' : 'En attente'}
                            </Text>
                        </View>
                    </View>

                    <View style={[s.cardRow, { marginTop: scaleSize(8) }]}>
                        <View style={s.metaChip}>
                            <Ionicons name="calendar-outline" size={scaleSize(12)} color={colors.textMuted} />
                            <Text style={s.metaText}>{formatDate(item.payment_date || item.date)}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name={modeConfig.icon} size={scaleSize(12)} color={modeConfig.color} />
                            <Text style={[s.metaText, { color: modeConfig.color }]}>{modeLabel.label}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Paiements" showBackButton />

            <View style={s.statsBar}>
                {[
                    { label: 'Total paiements', val: payments.length, color: colors.primary },
                    { label: 'Montant total', val: fmt(totalAmount) + ' MAD', color: '#059669' },
                ].map(st => (
                    <View key={st.label} style={s.statItem}>
                        <Text style={[s.statNum, { color: st.color }]}>{st.val}</Text>
                        <Text style={s.statLabel}>{st.label}</Text>
                    </View>
                ))}
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(18)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher par fournisseur, montant..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={setSearchText}
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText('')}>
                        <Ionicons name="close-circle" size={scaleSize(18)} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <ListSkeleton />
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(true); }}
                            colors={[colors.primary]} tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={() => (
                        <View style={s.empty}>
                            <View style={[s.emptyIcon, { backgroundColor: colors.primary + '12' }]}>
                                <MaterialCommunityIcons name="credit-card-off" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucun paiement'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer un paiement'}
                            </Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12), paddingBottom: scaleSize(100) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            <FloatingActionButton
                visible={canManage}
                onPress={() => goToForm('create', null)}
            />

            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem ? () => goToForm('view', selectedItem) : null}
                onEdit={selectedItem && canManage ? () => goToForm('edit', selectedItem) : null}
                onDelete={selectedItem && canManage ? () => handleDeleteRequest(selectedItem) : null}
            />

            <ConfirmDeleteModal
                visible={deleteItem !== null}
                onCancel={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                itemName={deleteItem && deleteItem.supplier ? deleteItem.supplier.name : ''}
            />
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container:   { flex: 1, backgroundColor: colors.background },
    statsBar: {
        flexDirection: 'row', backgroundColor: colors.card,
        borderBottomWidth: 1, borderBottomColor: colors.border,
        paddingVertical: scaleSize(12),
    },
    statItem:    { flex: 1, alignItems: 'center' },
    statNum:     { fontSize: scaleFont(20), fontWeight: '800' },
    statLabel:   { fontSize: scaleFont(11), color: colors.textMuted, marginTop: scaleSize(2) },
    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(12),
        marginHorizontal: scaleSize(16), marginVertical: scaleSize(12),
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(11),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    searchInput: { flex: 1, fontSize: scaleFont(14), color: colors.text },
    loader:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
        flexDirection: 'row', backgroundColor: colors.card,
        borderRadius: scaleSize(16), marginBottom: scaleSize(10),
        borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden', elevation: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 6,
    },
    cardAccent:  { width: scaleSize(4) },
    cardBody:    { flex: 1, padding: scaleSize(14) },
    cardRow:     { flexDirection: 'row', alignItems: 'center' },
    supplierAvatar: {
        width: scaleSize(40), height: scaleSize(40),
        borderRadius: scaleSize(12), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    supplierLetter: { fontSize: scaleFont(18), fontWeight: '800' },
    supplierName:   { fontSize: scaleFont(15), fontWeight: '700', color: colors.text },
    amount:         { fontSize: scaleFont(17), fontWeight: '800' },
    currency:       { fontSize: scaleFont(11), color: colors.textMuted },
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2, borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(4),
        marginRight: scaleSize(6), gap: scaleSize(4),
    },
    metaText:    { fontSize: scaleFont(11), color: colors.textMuted },
    tag: {
        flexDirection: 'row', alignItems: 'center', borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(3), gap: scaleSize(4),
    },
    tagText:     { fontSize: scaleFont(11), fontWeight: '600' },
    empty: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
        paddingTop: scaleSize(60),
    },
    emptyIcon: {
        width: scaleSize(80), height: scaleSize(80), borderRadius: scaleSize(40),
        justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16),
    },
    emptyTitle:  { fontSize: scaleFont(18), fontWeight: '700', color: colors.text },
    emptySub:    { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(6) },
});

export default PaymentScreen;
