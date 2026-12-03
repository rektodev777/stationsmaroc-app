import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useDeferredValue, useMemo, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, RefreshControl, StyleSheet, Platform } from 'react-native';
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
    const hasLoadedRef = useRef(false);
    const listRef = useRef(null);
    const scrollOffset = useRef(0);
    const restoreScroll = useRef(false);
    const deferredSearchText = useDeferredValue(searchText);

    const fetchData = useCallback(async () => {
        if (!hasLoadedRef.current) setLoading(true);
        try {
            const data = await getSales(navigation);
            const saleDate = sale => sale.start_date || sale.shift?.date_debut || sale.shifts?.[0]?.date_debut || sale.sale_date || sale.created_at;
            const sorted = (data || []).sort((a, b) => new Date(saleDate(b)) - new Date(saleDate(a)));
            setSales(sorted);
            hasLoadedRef.current = true;
        } catch (e) {
            setMessageModal({ visible: true, title: 'Erreur', message: e.message || 'Impossible de charger les ventes.', type: 'error' });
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

    const fmt = v => numberValue(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const filtered = useMemo(() => {
        const term = deferredSearchText.trim().toLocaleLowerCase('fr');
        if (!term) return sales;
        return sales.filter(s =>
            (getSaleStartDate(s) || '').toLowerCase().includes(term) ||
            (getSaleEndDate(s) || '').toLowerCase().includes(term) ||
            (s.reference || '').toLowerCase().includes(term) ||
            getSaleTotal(s).toString().includes(term) ||
            getSaleTpe(s).toString().includes(term) ||
            getSaleCredit(s).toString().includes(term) ||
            getSaleCash(s).toString().includes(term)
        );
    }, [sales, deferredSearchText]);

    const goToForm = (mode, sale) => {
        restoreScroll.current = true;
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

        filtered.forEach(sale => {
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


    const renderItem = ({ item }) => {
        if (item.type === 'month') {
            return (
                <View style={s.monthHeader}>
                    <Text style={s.monthTitle}>{item.label}</Text>
                </View>
            );
        }

        if (item.type === 'day') {
            return (
                <View style={s.dayHeader}>
                    <View style={s.dayLine} />
                    <Text style={s.dayTitle}>{item.label}</Text>
                    <View style={s.dayLine} />
                </View>
            );
        }

        const sale = item.sale;
        const startDate = getSaleStartDate(sale);
        const endDate = getSaleEndDate(sale);
        const samePeriodDay = dateKey(parseSaleDate(startDate)) === dateKey(parseSaleDate(endDate));
        const periodLabel = samePeriodDay ? formatDayLabel(startDate) : formatDate(startDate) + ' - ' + formatDate(endDate);

        return (
            <TouchableOpacity
                style={s.item}
                onPress={() => openOptions(sale)}
                activeOpacity={0.75}
                disabled={!canView}
            >

                <View style={s.info}>
                    <View style={s.titleRow}>
                        <Text style={s.name} numberOfLines={1}>{periodLabel}</Text>
                        <View style={s.amountInline}>
                            <Text style={[s.amount, { color: colors.primary }]}>{fmt(getSaleTotal(sale))}</Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                    </View>
                    <View style={s.tagRow}>
                        <View style={s.tag}>
                            <Ionicons name="cash-outline" size={scaleSize(11)} color={colors.success} />
                            <Text style={[s.tagTxt, { color: colors.success }]}>Cash: {fmt(getSaleCash(sale))}</Text>
                        </View>
                        <View style={[s.tag, getSaleCredit(sale) > 0 && { backgroundColor: colors.dangerSoft }]}>
                            <Ionicons name="person-outline" size={scaleSize(11)} color={getSaleCredit(sale) > 0 ? colors.danger : colors.textMuted} />
                            <Text style={[s.tagTxt, getSaleCredit(sale) > 0 && { color: colors.danger }]}>Crédit: {fmt(getSaleCredit(sale))}</Text>
                        </View>
                        <View style={[s.tag, getSaleTpe(sale) > 0 && { backgroundColor: colors.primarySoft }]}>
                            <Ionicons name="card-outline" size={scaleSize(11)} color={getSaleTpe(sale) > 0 ? colors.primary : colors.textMuted} />
                            <Text style={[s.tagTxt, getSaleTpe(sale) > 0 && { color: colors.primary }]}>TPE: {fmt(getSaleTpe(sale))}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Ventes" showBackButton />

            {/* Search */}
            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher par date ou montant..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={setSearchText}
                    autoCorrect={false}
                    returnKeyType="search"
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText('')} accessibilityLabel="Effacer la recherche">
                        <Ionicons name="close-circle" size={scaleSize(17)} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <ListSkeleton />
            ) : (
                <FlatList
                    ref={listRef}
                    onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.y; }}
                    scrollEventThrottle={100}
                    onContentSizeChange={() => {
                        if (restoreScroll.current) {
                            listRef.current?.scrollToOffset({ offset: scrollOffset.current, animated: false });
                            restoreScroll.current = false;
                        }
                    }}
                    data={groupedRows}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(); }}
                            colors={[colors.primary]} tintColor={colors.primary}
                        />
                    }
                    initialNumToRender={14}
                    maxToRenderPerBatch={12}
                    updateCellsBatchingPeriod={40}
                    windowSize={7}
                    removeClippedSubviews={Platform.OS === 'android'}
                    keyboardDismissMode="on-drag"
                    keyboardShouldPersistTaps="handled"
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

    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        marginHorizontal: scaleSize(16),
        marginTop: scaleSize(10),
        marginBottom: scaleSize(10),
        paddingHorizontal: scaleSize(12),
        paddingVertical: scaleSize(9),
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 1,
    },
    searchInput: { flex: 1, fontSize: scaleFont(13), color: colors.text, fontWeight: '500' },

    monthHeader: {
        alignItems: 'center',
        paddingTop: scaleSize(10),
        paddingBottom: scaleSize(8),
    },
    monthTitle: {
        fontSize: scaleFont(12),
        fontWeight: '800',
        color: colors.textMuted,
        textTransform: 'uppercase',
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(999),
        paddingHorizontal: scaleSize(12),
        paddingVertical: scaleSize(5),
        overflow: 'hidden',
    },
    dayHeader: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), marginBottom: scaleSize(8), marginTop: scaleSize(2) },
    dayLine: { flex: 1, height: 1, backgroundColor: colors.border },
    dayTitle: { fontSize: scaleFont(12), fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase' },

    item: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: scaleSize(14),
        padding: scaleSize(14),
        marginBottom: scaleSize(8),
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 1,
    },
    info: { flex: 1, minWidth: 0 },
    titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: scaleSize(8), marginBottom: scaleSize(3) },
    name: { flex: 1, fontSize: scaleFont(15), fontWeight: '600', color: colors.text, marginBottom: scaleSize(4) },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5) },
    tag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleSize(4),
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(7),
        paddingHorizontal: scaleSize(7),
        paddingVertical: scaleSize(4),
    },
    tagTxt: { fontSize: scaleFont(11), color: colors.textMuted, fontWeight: '600' },
    amountInline: { alignItems: 'flex-end', flexShrink: 0 },
    amount: { fontSize: scaleFont(15), fontWeight: '900' },
    currency: { fontSize: scaleFont(10), color: colors.textMuted, fontWeight: '700' },

    empty: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: scaleSize(60),
    },
    emptyIcon: {
        width: scaleSize(80),
        height: scaleSize(80),
        borderRadius: scaleSize(40),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: scaleSize(16),
    },
    emptyTitle: { fontSize: scaleFont(18), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(6) },
});

export default SaleScreen;
