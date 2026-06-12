import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl, Alert, StyleSheet,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getPurchases, deletePurchase } from '../../services/purchaseService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import ListSkeleton from '../../components/ListSkeleton';

const STATUS_CONFIG = {
    paid:             { label: 'Payé',             color: '#059669', bg: '#D1FAE5' },
    partially_paid:   { label: 'Partiel',          color: '#D97706', bg: '#FEF3C7' },
    unpaid:           { label: 'Non payé',         color: '#DC2626', bg: '#FEE2E2' },
};

const PurchaseScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { user: currentUser, hasPermission } = useAuth();

    const [purchases,    setPurchases]    = useState([]);
    const [loading,      setLoading]      = useState(true);
    const [refreshing,   setRefreshing]   = useState(false);
    const [searchText,   setSearchText]   = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteItem,   setDeleteItem]   = useState(null);

    const canManage = hasPermission('purchases');

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const [data] = await Promise.all([
                getPurchases(navigation),
            ]);
            const sorted = (data || []).sort((a, b) => new Date(b.purchase_date || b.date) - new Date(a.purchase_date || a.date));
            setPurchases(sorted);
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() =>
        purchases.filter(p =>
            ((p.supplier && p.supplier.name) || '').toLowerCase().includes(searchText.toLowerCase()) ||
            ((p.product && p.product.name) || '').toLowerCase().includes(searchText.toLowerCase())
        ), [purchases, searchText]);

    const goToForm = (mode, purchase) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('PurchaseForm', { mode, purchaseId: purchase ? purchase.id : null });
    };

    const openOptions = (item) => {
        setSelectedItem(item);
        setOptionsVisible(true);
    };

    const handleDelete = async () => {
        try {
            await deletePurchase(deleteItem.id, navigation);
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

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const st = STATUS_CONFIG[item.status || item.payment_status] || STATUS_CONFIG.unpaid;
        const supplierName = (item.supplier && item.supplier.name) || 'Fournisseur inconnu';
        const productName = (item.product && item.product.name) || '';

        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
            >
                <View style={[s.cardAccent, { backgroundColor: st.color }]} />

                <View style={s.cardBody}>
                    <View style={s.cardRow}>
                        <View style={[s.supplierAvatar, { backgroundColor: colors.primary + '18' }]}>
                            <Text style={[s.supplierLetter, { color: colors.primary }]}>
                                {supplierName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.supplierName} numberOfLines={1}>{supplierName}</Text>
                            {productName ? (
                                <Text style={s.reference}>{productName}</Text>
                            ) : null}
                        </View>
                        {item.supplier?.partner ? (
                            <View style={s.partnerBadge}>
                                <Ionicons name="business-outline" size={scaleSize(12)} color="#fff" />
                                <Text style={s.partnerText}>{item.supplier.partner.name}</Text>
                            </View>
                        ) : null}
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[s.amount, { color: colors.primary }]}>
                                {fmt(item.total_price || item.total_amount)}
                            </Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                    </View>

                    <View style={[s.cardRow, { marginTop: scaleSize(10) }]}>
                        <View style={s.metaChip}>
                            <Ionicons name="calendar-outline" size={scaleSize(12)} color={colors.textMuted} />
                            <Text style={s.metaText}>{formatDate(item.purchase_date || item.date)}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name="cube-outline" size={scaleSize(12)} color={colors.textMuted} />
                            <Text style={s.metaText}>Qté: {item.quantity || 0}</Text>
                        </View>
                        <View style={[s.statusBadge, { backgroundColor: st.bg }]}>
                            <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Achats" showBackButton />

            {/* Stats bar */}
            <View style={s.statsBar}>
                {[
                    { label: 'Total',    val: purchases.length,                                          color: colors.primary },
                    { label: 'Payés',    val: purchases.filter(p => (p.status || p.payment_status) === 'paid').length, color: '#059669' },
                    { label: 'En cours', val: purchases.filter(p => (p.status || p.payment_status) !== 'paid').length, color: '#DC2626' },
                ].map(st => (
                    <View key={st.label} style={s.statItem}>
                        <Text style={[s.statNum, { color: st.color }]}>{st.val}</Text>
                        <Text style={s.statLabel}>{st.label}</Text>
                    </View>
                ))}
            </View>

            {/* Search */}
            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(18)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher par fournisseur, référence..."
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
                                <MaterialCommunityIcons name="cart-off" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucun achat'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer un achat'}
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
    reference:      { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(2) },
    amount:         { fontSize: scaleFont(17), fontWeight: '800' },
    currency:       { fontSize: scaleFont(11), color: colors.textMuted },
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2, borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(4),
        marginRight: scaleSize(6), gap: scaleSize(4),
    },
    metaText:    { fontSize: scaleFont(11), color: colors.textMuted },
    partnerBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.primary, borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(3),
        marginTop: scaleSize(6), alignSelf: 'flex-start', gap: scaleSize(4),
    },
    partnerText: { fontSize: scaleFont(10), color: '#fff', fontWeight: '600' },
    statusBadge: { borderRadius: scaleSize(20), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(3), marginLeft: 'auto' },
    statusText:  { fontSize: scaleFont(11), fontWeight: '700' },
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

export default PurchaseScreen;