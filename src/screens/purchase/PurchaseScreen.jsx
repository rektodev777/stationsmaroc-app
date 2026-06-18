import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl, Alert, StyleSheet } from 'react-native';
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
    paid: { label: 'Payé', color: '#059669', bg: '#D1FAE5' },
    partially_paid: { label: 'Partiel', color: '#D97706', bg: '#FEF3C7' },
    unpaid: { label: 'Non payé', color: '#DC2626', bg: '#FEE2E2' },
};

const PurchaseScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { user: currentUser, hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('purchases.create') || hasPermission('all');
    const canView = hasPermission('purchases.show') || hasPermission('all');
    const canEdit = hasPermission('purchases.edit') || hasPermission('all');
    const canDelete = hasPermission('purchases.destroy') || hasPermission('all');

    const [purchases, setPurchases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);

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
        // 🔥 Ne permettre l'ouverture que si l'utilisateur a la permission de voir
        if (canView) {
            setSelectedItem(item);
            setOptionsVisible(true);
        }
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
        return date.getDate().toString().padStart(2, '0') + '/' +
            (date.getMonth() + 1).toString().padStart(2, '0') + '/' +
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
                disabled={!canView}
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
                                <Ionicons name="business-outline" size={scaleSize(10)} color="#fff" />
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

                    <View style={[s.cardRow, { marginTop: scaleSize(6) }]}>
                        <View style={s.metaChip}>
                            <Ionicons name="calendar-outline" size={scaleSize(10)} color={colors.textMuted} />
                            <Text style={s.metaText}>{formatDate(item.purchase_date || item.date)}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name="cube-outline" size={scaleSize(10)} color={colors.textMuted} />
                            <Text style={s.metaText}>
                                Qté: {Number(item.quantity || 0).toFixed(2)}
                            </Text>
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

            {/* Stats bar - compact */}
            <View style={s.statsBar}>
                {[
                    { label: 'Total', val: purchases.length, color: colors.primary },
                    { label: 'Payés', val: purchases.filter(p => (p.status || p.payment_status) === 'paid').length, color: '#059669' },
                    { label: 'En cours', val: purchases.filter(p => (p.status || p.payment_status) !== 'paid').length, color: '#DC2626' },
                ].map(st => (
                    <View key={st.label} style={s.statItem}>
                        <Text style={[s.statNum, { color: st.color }]}>{st.val}</Text>
                        <Text style={s.statLabel}>{st.label}</Text>
                    </View>
                ))}
            </View>

            {/* Search - compact */}
            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(6) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={setSearchText}
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText('')}>
                        <Ionicons name="close-circle" size={scaleSize(16)} color={colors.textMuted} />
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
                                <MaterialCommunityIcons name="cart-off" size={scaleSize(32)} color={colors.primary} />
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
                        { paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(8), paddingBottom: scaleSize(80) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {/* 🔥 FAB visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => goToForm('create', null)}
            />

            {/* 🔥 OptionsModal avec permissions */}
            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem && canView ? () => goToForm('view', selectedItem) : null}
                onEdit={selectedItem && canEdit ? () => goToForm('edit', selectedItem) : null}
                onDelete={selectedItem && canDelete ? () => handleDeleteRequest(selectedItem) : null}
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
    container: { flex: 1, backgroundColor: colors.background },

    // Stats compactes
    statsBar: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingVertical: scaleSize(8),
    },
    statItem: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: scaleFont(16), fontWeight: '800' },
    statLabel: { fontSize: scaleFont(10), color: colors.textMuted, marginTop: scaleSize(1) },

    // Search compact
    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(10),
        marginHorizontal: scaleSize(14), marginVertical: scaleSize(8),
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
        borderWidth: 1, borderColor: colors.border,
    },
    searchInput: { flex: 1, fontSize: scaleFont(13), color: colors.text, paddingVertical: scaleSize(4) },

    // Card compacte
    card: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        marginBottom: scaleSize(6),
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },
    cardAccent: { width: scaleSize(3) },
    cardBody: { flex: 1, padding: scaleSize(10) },
    cardRow: { flexDirection: 'row', alignItems: 'center' },

    // Avatar plus petit
    supplierAvatar: {
        width: scaleSize(34),
        height: scaleSize(34),
        borderRadius: scaleSize(8),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scaleSize(8),
    },
    supplierLetter: { fontSize: scaleFont(14), fontWeight: '800' },
    supplierName: {
        fontSize: scaleFont(13),
        fontWeight: '600',
        color: colors.text
    },
    reference: {
        fontSize: scaleFont(11),
        color: colors.textMuted,
        marginTop: scaleSize(1)
    },
    amount: {
        fontSize: scaleFont(14),
        fontWeight: '700'
    },
    currency: {
        fontSize: scaleFont(10),
        color: colors.textMuted
    },

    // Badges compacts
    partnerBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.primary, borderRadius: scaleSize(4),
        paddingHorizontal: scaleSize(6), paddingVertical: scaleSize(2),
        marginRight: scaleSize(6), gap: scaleSize(3),
    },
    partnerText: {
        fontSize: scaleFont(9),
        color: '#fff',
        fontWeight: '600'
    },
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(4),
        paddingHorizontal: scaleSize(6),
        paddingVertical: scaleSize(2),
        marginRight: scaleSize(4),
        gap: scaleSize(3),
    },
    metaText: {
        fontSize: scaleFont(9),
        color: colors.textMuted
    },
    statusBadge: {
        borderRadius: scaleSize(12),
        paddingHorizontal: scaleSize(8),
        paddingVertical: scaleSize(2),
        marginLeft: 'auto'
    },
    statusText: {
        fontSize: scaleFont(9),
        fontWeight: '700'
    },

    // Empty state compact
    empty: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: scaleSize(40),
    },
    emptyIcon: {
        width: scaleSize(60),
        height: scaleSize(60),
        borderRadius: scaleSize(30),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: scaleSize(12),
    },
    emptyTitle: {
        fontSize: scaleFont(16),
        fontWeight: '700',
        color: colors.text
    },
    emptySub: {
        fontSize: scaleFont(12),
        color: colors.textMuted,
        marginTop: scaleSize(4)
    },
});

export default PurchaseScreen;