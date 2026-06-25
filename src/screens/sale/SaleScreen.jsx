import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl, Alert, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getSales, deleteSale } from '../../services/saleService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import ListSkeleton from '../../components/ListSkeleton';

const SaleScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { user, hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('sales.create') || hasPermission('all');
    const canView = hasPermission('sales.show') || hasPermission('all');
    const canEdit = hasPermission('sales.edit') || hasPermission('all');
    const canDelete = hasPermission('sales.destroy') || hasPermission('all');

    const [sales, setSales] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getSales(navigation);
            const saleDate = sale => sale.start_date || sale.shift?.date_debut || sale.shifts?.[0]?.date_debut || sale.sale_date || sale.created_at;
            const sorted = (data || []).sort((a, b) => new Date(saleDate(b)) - new Date(saleDate(a)));
            setSales(sorted);
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    function numberValue(value) {
        if (value === null || value === undefined || value === '') return 0;
        if (typeof value === 'object') return numberValue(value.total ?? value.amount ?? value.value);
        const parsed = parseFloat(value);
        return Number.isFinite(parsed) ? parsed : 0;
    };

    const getSaleStartDate = sale => sale.start_date || sale.shift?.date_debut || sale.shifts?.[0]?.date_debut || sale.sale_date || sale.created_at;
    const getSaleEndDate = sale => sale.end_date || sale.shift?.date_fin || sale.shifts?.[0]?.date_fin || sale.sale_date || sale.created_at;
    const getSaleTotal = sale => numberValue(sale.total_sales_amount ?? sale.total_price);
    const getSaleTpe = sale => numberValue(sale.total_tpe_amount ?? sale.tpe_total ?? sale.tpe);
    const getSaleCredit = sale => numberValue(sale.total_credit_amount ?? sale.credit);
    const getSaleCash = sale => numberValue(sale.cash_amount ?? sale.cash);
    const getProductCount = sale => (sale.product_sales || sale.productSales || []).length;
    const getCreditCount = sale => (sale.credits || []).length;

    const fmt = v => numberValue(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const filtered = useMemo(() => {
        const term = searchText.toLowerCase();
        return sales.filter(s =>
            (getSaleStartDate(s) || '').toLowerCase().includes(term) ||
            (getSaleEndDate(s) || '').toLowerCase().includes(term) ||
            (s.reference || '').toLowerCase().includes(term) ||
            getSaleTotal(s).toString().includes(term) ||
            getSaleTpe(s).toString().includes(term) ||
            getSaleCredit(s).toString().includes(term) ||
            getSaleCash(s).toString().includes(term)
        );
    }, [sales, searchText]);

    const goToForm = (mode, sale) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('SaleForm', { mode, saleId: sale ? sale.id : null });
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
            await deleteSale(deleteItem.id, navigation);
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

    const formatDate = (d) => {
        if (!d) return '-';
        const date = new Date(d);
        return date.getDate().toString().padStart(2, '0') + '/' +
            (date.getMonth() + 1).toString().padStart(2, '0') + '/' +
            date.getFullYear();
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const totalAmount = useMemo(() =>
        sales.reduce((sum, sale) => sum + getSaleTotal(sale), 0),
        [sales]
    );

    const renderItem = ({ item }) => {
        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                <View style={[s.cardAccent, { backgroundColor: colors.primary }]} />

                <View style={s.cardBody}>
                    <View style={s.cardRow}>
                        <View style={[s.supplierAvatar, { backgroundColor: colors.primary + '18' }]}>
                            <Text style={[s.supplierLetter, { color: colors.primary }]}>V</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.supplierName} numberOfLines={1}>
                                {formatDate(getSaleStartDate(item))} - {formatDate(getSaleEndDate(item))}
                            </Text>
                            {item.reference ? (
                                <Text style={s.reference}>Réf: {item.reference}</Text>
                            ) : (
                                <Text style={s.reference}>Période de vente</Text>
                            )}
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[s.amount, { color: colors.primary }]}>
                                {fmt(getSaleTotal(item))}
                            </Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                    </View>

                    <View style={s.metaGrid}>
                        <View style={s.metaChip}>
                            <Ionicons name="cash-outline" size={scaleSize(12)} color={colors.success} />
                            <Text style={s.metaText}>Espece: {fmt(getSaleCash(item))}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name="card-outline" size={scaleSize(12)} color={colors.primary} />
                            <Text style={s.metaText}>TPE: {fmt(getSaleTpe(item))}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name="person-outline" size={scaleSize(12)} color={colors.danger} />
                            <Text style={s.metaText}>Credit: {fmt(getSaleCredit(item))}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Ventes" showBackButton />

            {/* Stats bar */}
            <View style={s.statsBar}>
                {[
                    { label: 'Total', val: sales.length, color: colors.primary },
                    { label: 'Montant', val: fmt(totalAmount) + ' MAD', color: colors.primary },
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
                    placeholder="Rechercher par date ou montant..."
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
                                <MaterialCommunityIcons name="cash-register" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucune vente'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer une vente'}
                            </Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12), paddingBottom: scaleSize(100) },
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
                itemName={deleteItem ? `Vente du ${formatDate(getSaleStartDate(deleteItem))}` : ''}
            />
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    statsBar: {
        flexDirection: 'row', backgroundColor: colors.card,
        borderBottomWidth: 1, borderBottomColor: colors.border,
        paddingVertical: scaleSize(12),
    },
    statItem: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: scaleFont(20), fontWeight: '800' },
    statLabel: { fontSize: scaleFont(11), color: colors.textMuted, marginTop: scaleSize(2) },
    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(12),
        marginHorizontal: scaleSize(16), marginVertical: scaleSize(12),
        paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(11),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    searchInput: { flex: 1, fontSize: scaleFont(14), color: colors.text },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
        flexDirection: 'row', backgroundColor: colors.card,
        borderRadius: scaleSize(16), marginBottom: scaleSize(10),
        borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden', elevation: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 6,
    },
    cardAccent: { width: scaleSize(4) },
    cardBody: { flex: 1, padding: scaleSize(14) },
    cardRow: { flexDirection: 'row', alignItems: 'center' },
    supplierAvatar: {
        width: scaleSize(40), height: scaleSize(40),
        borderRadius: scaleSize(12), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    supplierLetter: { fontSize: scaleFont(18), fontWeight: '800' },
    supplierName: { fontSize: scaleFont(15), fontWeight: '700', color: colors.text },
    reference: { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(2) },
    amount: { fontSize: scaleFont(17), fontWeight: '800' },
    currency: { fontSize: scaleFont(11), color: colors.textMuted },
    metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(6), marginTop: scaleSize(10) },
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2, borderRadius: scaleSize(7),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(5),
        gap: scaleSize(4),
    },
    metaText: { fontSize: scaleFont(11), color: colors.textMuted, fontWeight: '600' },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: scaleSize(8) },
    statusBadge: { borderRadius: scaleSize(20), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(3), marginLeft: 'auto' },
    statusText: { fontSize: scaleFont(11), fontWeight: '700' },
    empty: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
        paddingTop: scaleSize(60),
    },
    emptyIcon: {
        width: scaleSize(80), height: scaleSize(80), borderRadius: scaleSize(40),
        justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16),
    },
    emptyTitle: { fontSize: scaleFont(18), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(6) },
});

export default SaleScreen;