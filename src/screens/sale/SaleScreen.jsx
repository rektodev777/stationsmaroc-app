import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, RefreshControl, StyleSheet, Animated } from 'react-native';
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
import AppMessageModal from '../../components/AppMessageModal';

const SaleScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { user, hasPermission } = useAuth();

    // Permissions specifiques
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
    const [messageModal, setMessageModal] = useState({ visible: false, title: '', message: '', type: 'error' });
    const searchAnim = useRef(new Animated.Value(0)).current;
    const listAnim = useRef(new Animated.Value(0)).current;

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getSales(navigation);
            const saleDate = sale => sale.start_date || sale.shift?.date_debut || sale.shifts?.[0]?.date_debut || sale.sale_date || sale.created_at;
            const sorted = (data || []).sort((a, b) => new Date(saleDate(b)) - new Date(saleDate(a)));
            setSales(sorted);
        } catch (e) {
            setMessageModal({ visible: true, title: 'Erreur', message: e.message || 'Impossible de charger les ventes.', type: 'error' });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useEffect(() => {
        Animated.timing(searchAnim, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
        }).start();
    }, [searchAnim]);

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
        // Ne permettre l'ouverture que si l'utilisateur a la permission de voir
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
            setMessageModal({ visible: true, title: 'Erreur', message: e.message || 'Impossible de supprimer la vente.', type: 'error' });
        }
    };

    const handleDeleteRequest = (item) => {
        setOptionsVisible(false);
        setDeleteItem(item);
    };

    const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

    const parseSaleDate = value => {
        if (!value) return null;
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    };

    const dateKey = date => date ? date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') : 'unknown';
    const isSameDay = (a, b) => a && b && dateKey(a) === dateKey(b);

    const formatDate = (d) => {
        const date = parseSaleDate(d);
        if (!date) return '-';
        return date.getDate().toString().padStart(2, '0') + ' ' + MONTHS[date.getMonth()] + ' ' + date.getFullYear();
    };

    const formatDayLabel = (d) => {
        const date = parseSaleDate(d);
        if (!date) return 'Date inconnue';
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);
        if (isSameDay(date, today)) return "Aujourd'hui";
        if (isSameDay(date, yesterday)) return 'Hier';
        return formatDate(date);
    };

    const formatMonthLabel = (d) => {
        const date = parseSaleDate(d);
        if (!date) return 'Sans date';
        const label = MONTHS[date.getMonth()];
        return label.charAt(0).toUpperCase() + label.slice(1) + ' ' + date.getFullYear();
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);


    const groupedRows = useMemo(() => {
        const rows = [];
        let currentMonth = null;
        let currentDay = null;

        const sortedSales = [...filtered].sort((a, b) => {
            const dateA = parseSaleDate(getSaleStartDate(a));
            const dateB = parseSaleDate(getSaleStartDate(b));
            return (dateB?.getTime() || 0) - (dateA?.getTime() || 0);
        });

        sortedSales.forEach(sale => {
            const date = parseSaleDate(getSaleStartDate(sale));
            const monthKey = date ? date.getFullYear() + '-' + date.getMonth() : 'unknown';
            const dayKey = dateKey(date);

            if (monthKey !== currentMonth) {
                currentMonth = monthKey;
                rows.push({ type: 'month', id: 'month-' + monthKey, label: formatMonthLabel(date) });
                currentDay = null;
            }

            if (dayKey !== currentDay) {
                currentDay = dayKey;
                rows.push({ type: 'day', id: 'day-' + dayKey, label: formatDayLabel(date) });
            }

            rows.push({ type: 'sale', id: sale.id, sale });
        });

        return rows;
    }, [filtered]);

    useEffect(() => {
        if (!loading) {
            listAnim.setValue(0);
            Animated.timing(listAnim, {
                toValue: 1,
                duration: 420,
                useNativeDriver: true,
            }).start();
        }
    }, [loading, groupedRows.length, listAnim]);

    const renderItem = ({ item, index }) => {
        const itemEntrance = {
            opacity: listAnim,
            transform: [{
                translateY: listAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [Math.min(18, 8 + index * 2), 0],
                }),
            }],
        };

        if (item.type === 'month') {
            return (
                <Animated.View style={[s.monthHeader, itemEntrance]}>
                    <Text style={s.monthTitle}>{item.label}</Text>
                </Animated.View>
            );
        }

        if (item.type === 'day') {
            return (
                <Animated.View style={[s.dayHeader, itemEntrance]}>
                    <View style={s.dayLine} />
                    <Text style={s.dayTitle}>{item.label}</Text>
                    <View style={s.dayLine} />
                </Animated.View>
            );
        }

        const sale = item.sale;
        const startDate = getSaleStartDate(sale);
        const endDate = getSaleEndDate(sale);
        const samePeriodDay = dateKey(parseSaleDate(startDate)) === dateKey(parseSaleDate(endDate));

        return (
            <Animated.View style={itemEntrance}>
            <TouchableOpacity
                style={s.card}
                onPress={() => openOptions(sale)}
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
                                {samePeriodDay ? formatDayLabel(startDate) : formatDate(startDate) + ' - ' + formatDate(endDate)}
                            </Text>
                            {sale.reference ? (
                                <Text style={s.reference}>Réf: {sale.reference}</Text>
                            ) : (
                                <Text style={s.reference}>{getProductCount(sale)} produit(s) - {getCreditCount(sale)} crédit(s)</Text>
                            )}
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[s.amount, { color: colors.primary }]}>
                                {fmt(getSaleTotal(sale))}
                            </Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                    </View>

                    <View style={s.metaGrid}>
                        <View style={s.metaChip}>
                            <Ionicons name="cash-outline" size={scaleSize(12)} color={colors.success} />
                            <Text style={s.metaText}>Espèce: {fmt(getSaleCash(sale))}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name="card-outline" size={scaleSize(12)} color={colors.primary} />
                            <Text style={s.metaText}>TPE: {fmt(getSaleTpe(sale))}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name="person-outline" size={scaleSize(12)} color={colors.danger} />
                            <Text style={s.metaText}>Crédit: {fmt(getSaleCredit(sale))}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
            </Animated.View>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Ventes" showBackButton />

            {/* Search */}
            <Animated.View
                style={[
                    s.searchWrap,
                    {
                        opacity: searchAnim,
                        transform: [{
                            translateY: searchAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-10, 0],
                            }),
                        }],
                    },
                ]}
            >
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
            </Animated.View>

            {loading ? (
                <ListSkeleton />
            ) : (
                <Animated.FlatList
                    data={groupedRows}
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

            {/* FAB visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => goToForm('create', null)}
            />

            {/* OptionsModal avec permissions */}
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

            <AppMessageModal
                visible={messageModal.visible}
                title={messageModal.title}
                message={messageModal.message}
                type={messageModal.type}
                onClose={() => setMessageModal(prev => ({ ...prev, visible: false }))}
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
    monthHeader: { paddingTop: scaleSize(14), paddingBottom: scaleSize(8) },
    monthTitle: { fontSize: scaleFont(18), fontWeight: '800', color: colors.text },
    dayHeader: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), marginBottom: scaleSize(8), marginTop: scaleSize(2) },
    dayLine: { flex: 1, height: 1, backgroundColor: colors.border },
    dayTitle: { fontSize: scaleFont(12), fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase' },
    card: {
        flexDirection: 'row', backgroundColor: colors.card,
        borderRadius: scaleSize(12), marginBottom: scaleSize(10),
        borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden', elevation: 1,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 4,
    },
    cardAccent: { width: scaleSize(4) },
    cardBody: { flex: 1, padding: scaleSize(12) },
    cardRow: { flexDirection: 'row', alignItems: 'center' },
    supplierAvatar: {
        width: scaleSize(40), height: scaleSize(40),
        borderRadius: scaleSize(10), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    supplierLetter: { fontSize: scaleFont(18), fontWeight: '800' },
    supplierName: { fontSize: scaleFont(14), fontWeight: '800', color: colors.text },
    reference: { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(2) },
    amount: { fontSize: scaleFont(16), fontWeight: '900' },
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
