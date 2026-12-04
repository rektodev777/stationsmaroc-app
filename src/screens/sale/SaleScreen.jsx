import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, RefreshControl, StyleSheet, Platform, Modal, ScrollView } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getSales, deleteSale } from '../../services/saleService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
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
    const [filtersVisible, setFiltersVisible] = useState(false);
    const [filters, setFilters] = useState({ preset: 'all', startDate: null, endDate: null, payment: 'all', sort: 'desc' });
    const [draftFilters, setDraftFilters] = useState(filters);
    const [datePicker, setDatePicker] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);
    const [deleteError, setDeleteError] = useState('');
    const [messageModal, setMessageModal] = useState({ visible: false, title: '', message: '', type: 'error' });
    const hasLoadedRef = useRef(false);
    const requestIdRef = useRef(0);
    const listRef = useRef(null);
    const scrollOffset = useRef(0);
    const restoreScroll = useRef(false);

    const fetchData = useCallback(async () => {
        const requestId = ++requestIdRef.current;
        if (!hasLoadedRef.current) setLoading(true);
        try {
            const data = await getSales(navigation);
            if (requestId !== requestIdRef.current) return;
            const saleDate = sale => sale.start_date || sale.shift?.date_debut || sale.shifts?.[0]?.date_debut || sale.sale_date || sale.created_at;
            const sorted = (data || []).sort((a, b) => new Date(saleDate(b)) - new Date(saleDate(a)));
            setSales(sorted);
            hasLoadedRef.current = true;
        } catch (e) {
            if (requestId !== requestIdRef.current) return;
            setMessageModal({ visible: true, title: 'Erreur', message: e.message || 'Impossible de charger les ventes.', type: 'error' });
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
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

    const fmt = v => {
        const [integer, decimals] = numberValue(v).toFixed(2).split('.');
        return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + decimals;
    };

    const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const parseSaleDate = value => {
        if (!value) return null;
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    };
    const dateKey = date => date ? date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') : 'unknown';
    const formatDate = value => {
        const date = parseSaleDate(value);
        return date ? `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : '-';
    };
    const formatSalePeriod = sale => {
        if (!sale) return '';
        const start = getSaleStartDate(sale);
        const end = getSaleEndDate(sale);
        const startDate = parseSaleDate(start);
        const endDate = parseSaleDate(end);
        if (!startDate || !endDate || dateKey(startDate) === dateKey(endDate)) return formatDate(start);
        return `${formatDate(start)} – ${formatDate(end)}`;
    };
    const formatMonthLabel = value => {
        const date = parseSaleDate(value);
        if (!date) return 'Sans date';
        const month = MONTHS[date.getMonth()];
        return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${date.getFullYear()}`;
    };

    const localDateValue = date => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const getDateRange = useCallback(value => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (value.preset === 'today') return { from: localDateValue(today), to: localDateValue(today) };
        if (value.preset === 'yesterday') {
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            return { from: localDateValue(yesterday), to: localDateValue(yesterday) };
        }
        if (value.preset === 'week') {
            const from = new Date(today);
            from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
            return { from: localDateValue(from), to: localDateValue(today) };
        }
        if (value.preset === 'month' || value.preset === 'previousMonth') {
            const offset = value.preset === 'month' ? 0 : -1;
            const from = new Date(now.getFullYear(), now.getMonth() + offset, 1);
            const to = value.preset === 'month' ? today : new Date(now.getFullYear(), now.getMonth(), 0);
            return { from: localDateValue(from), to: localDateValue(to) };
        }
        if (value.preset === 'custom') return { from: value.startDate, to: value.endDate };
        return { from: null, to: null };
    }, []);

    const filtered = useMemo(() => {
        const term = searchText.trim().toLocaleLowerCase('fr');
        const { from, to } = getDateRange(filters);
        return sales.filter(sale => {
            const start = parseSaleDate(getSaleStartDate(sale));
            const startKey = start ? dateKey(start) : '';
            const matchesTerm = !term || [
                getSaleStartDate(sale), getSaleEndDate(sale), sale.reference,
                getSaleTotal(sale), getSaleTpe(sale), getSaleCredit(sale), getSaleCash(sale),
                fmt(getSaleTotal(sale)), fmt(getSaleTpe(sale)), fmt(getSaleCredit(sale)), fmt(getSaleCash(sale)),
                formatDate(getSaleStartDate(sale)), formatDate(getSaleEndDate(sale)),
            ].some(value => String(value ?? '').toLocaleLowerCase('fr').includes(term));
            const matchesRange = (!from || (startKey && startKey >= from)) && (!to || (startKey && startKey <= to));
            const matchesPayment = filters.payment === 'all' ||
                (filters.payment === 'cash' && getSaleCash(sale) > 0) ||
                (filters.payment === 'credit' && getSaleCredit(sale) > 0) ||
                (filters.payment === 'tpe' && getSaleTpe(sale) > 0);
            return matchesTerm && matchesRange && matchesPayment;
        }).sort((a, b) => {
            const direction = filters.sort === 'asc' ? 1 : -1;
            const dateA = parseSaleDate(getSaleStartDate(a))?.getTime() || 0;
            const dateB = parseSaleDate(getSaleStartDate(b))?.getTime() || 0;
            return direction * (dateA - dateB);
        });
    }, [sales, searchText, filters, getDateRange]);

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
        setDeleteError('');
        try {
            await deleteSale(deleteItem.id, navigation);
            setDeleteItem(null);
            setDeleteError('');
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            setDeleteError(e.message || 'Impossible de supprimer la vente. Réessayez.');
        }
    };

    const handleDeleteRequest = (item) => {
        setDeleteError('');
        setDeleteItem(item);
    };

    const activeFilter = filters.preset !== 'all' || filters.payment !== 'all' || filters.sort !== 'desc';
    const openFilters = () => {
        setDraftFilters(filters);
        setFiltersVisible(true);
    };
    const resetFilters = () => {
        const defaults = { preset: 'all', startDate: null, endDate: null, payment: 'all', sort: 'desc' };
        setFilters(defaults);
        setDraftFilters(defaults);
        setSearchText('');
        setDatePicker(null);
        setFiltersVisible(false);
        setRefreshing(true);
        fetchData();
    };
    const applyFilters = () => {
        if (draftFilters.preset === 'custom' && draftFilters.startDate && draftFilters.endDate && draftFilters.startDate > draftFilters.endDate) {
            setMessageModal({ visible: true, title: 'Période invalide', message: 'La date de début doit précéder la date de fin.', type: 'error' });
            return;
        }
        const nextFilters = { ...draftFilters };
        setFilters(nextFilters);
        setFiltersVisible(false);
        setRefreshing(true);
        fetchData();
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);


    const groupedRows = useMemo(() => {
        const rows = [];
        let currentMonth = null;
        let monthHeader = null;

        filtered.forEach(sale => {
            const date = parseSaleDate(getSaleStartDate(sale));
            const monthKey = date ? date.getFullYear() + '-' + date.getMonth() : 'unknown';

            if (monthKey !== currentMonth) {
                currentMonth = monthKey;
                monthHeader = { type: 'month', id: 'month-' + monthKey, label: formatMonthLabel(date), count: 0 };
                rows.push(monthHeader);
            }
            monthHeader.count += 1;
            rows.push({ type: 'sale', id: sale.id, sale });
        });

        return rows;
    }, [filtered]);

    const stickyMonthHeaders = useMemo(() => groupedRows.reduce((indices, row, index) => {
        if (row.type === 'month') indices.push(index);
        return indices;
    }, []), [groupedRows]);
    const filteredTotal = useMemo(() => filtered.reduce((totalAmount, sale) => totalAmount + getSaleTotal(sale), 0), [filtered]);
    const range = getDateRange(filters);
    const summaryPeriod = filters.preset === 'all'
        ? 'Toutes périodes'
        : filters.preset === 'custom'
            ? `${range.from ? range.from.split('-').reverse().join('/') : 'Début'} – ${range.to ? range.to.split('-').reverse().join('/') : 'Fin'}`
            : ({ today: "Aujourd'hui", yesterday: 'Hier', week: 'Cette semaine', month: 'Ce mois', previousMonth: 'Mois précédent' }[filters.preset] || 'Période');

    const setPreset = preset => setDraftFilters(current => ({ ...current, preset, ...(preset === 'custom' ? {} : { startDate: null, endDate: null }) }));
    const updateDate = (key, date) => setDraftFilters(current => ({ ...current, preset: 'custom', [key]: localDateValue(date) }));
    const paymentChoices = [
        { key: 'all', label: 'Tous' }, { key: 'cash', label: 'Espèces' },
        { key: 'credit', label: 'Crédit' }, { key: 'tpe', label: 'TPE' },
    ];
    const presetChoices = [
        { key: 'today', label: "Aujourd'hui" }, { key: 'yesterday', label: 'Hier' },
        { key: 'week', label: 'Cette semaine' }, { key: 'month', label: 'Ce mois' },
        { key: 'previousMonth', label: 'Mois précédent' }, { key: 'custom', label: 'Personnalisée' },
    ];


    const renderItem = ({ item }) => {
        if (item.type === 'month') {
            return (
                <View style={s.monthHeader}>
                    <Text style={s.monthTitle}>{item.label}</Text>
                    <Text style={s.monthCount}>{item.count} ventes</Text>
                </View>
            );
        }

        const sale = item.sale;
        const startDate = getSaleStartDate(sale);
        const endDate = getSaleEndDate(sale);
        const start = parseSaleDate(startDate);
        const end = parseSaleDate(endDate);
        const shortDate = date => date ? `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}` : '-';
        const periodLabel = !start || !end ? 'Date inconnue'
            : dateKey(start) === dateKey(end) ? shortDate(start)
                : `${shortDate(start)} – ${shortDate(end)}${start.getFullYear() !== end.getFullYear() ? ` ${end.getFullYear()}` : ''}`;
        const paymentLabel = `Espèces ${fmt(getSaleCash(sale))} dirhams, Crédit ${fmt(getSaleCredit(sale))}, TPE ${fmt(getSaleTpe(sale))}`;

        return (
            <TouchableOpacity
                style={s.item}
                onPress={() => openOptions(sale)}
                activeOpacity={0.75}
                disabled={!canView}
                accessibilityRole="button"
                accessibilityLabel={`Vente du ${periodLabel}, total ${fmt(getSaleTotal(sale))} MAD. ${paymentLabel}`}
            >
                <View style={s.info}>
                    <View style={s.titleRow}>
                        <View style={s.dateBadge}>
                            <Text style={s.dateDay}>{start ? String(start.getDate()).padStart(2, '0') : '--'}</Text>
                            <Text style={s.dateMonth}>{start ? MONTHS[start.getMonth()].slice(0, 3).toUpperCase() : '---'}</Text>
                        </View>
                        <Text style={s.name} numberOfLines={2}>{periodLabel}</Text>
                        <View style={s.amountInline}>
                            <Text style={[s.amount, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>{fmt(getSaleTotal(sale))}</Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={scaleSize(15)} color={colors.textMuted} />
                    </View>
                    <View style={s.tagRow}>
                        <View style={s.paymentItem}>
                            <View style={s.paymentLabel}>
                                <Ionicons name="cash-outline" size={scaleSize(12)} color={colors.success} />
                                <Text style={s.paymentName}>Espèces</Text>
                            </View>
                            <Text style={[s.tagTxt, { color: getSaleCash(sale) > 0 ? colors.success : colors.textMuted }]} numberOfLines={1} adjustsFontSizeToFit>{fmt(getSaleCash(sale))}</Text>
                        </View>
                        <View style={s.paymentItem}>
                            <View style={s.paymentLabel}>
                                <Ionicons name="person-outline" size={scaleSize(12)} color={colors.textSecondary} />
                                <Text style={s.paymentName}>Crédit</Text>
                            </View>
                            <Text style={[s.tagTxt, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit>{fmt(getSaleCredit(sale))}</Text>
                        </View>
                        <View style={s.paymentItem}>
                            <View style={s.paymentLabel}>
                                <Ionicons name="card-outline" size={scaleSize(12)} color={colors.textSecondary} />
                                <Text style={s.paymentName}>TPE</Text>
                            </View>
                            <Text style={[s.tagTxt, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit>{fmt(getSaleTpe(sale))}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <ListScreenLayout title="Ventes" style={s.container}>

            <View style={s.summary}>
                <View style={s.summaryLeft}>
                    <Text style={s.summaryLabel}>Total chargé</Text>
                    <View style={s.summaryAmountRow}>
                        <Text style={s.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>{fmt(filteredTotal)}</Text>
                        <Text style={s.summaryCurrency}>MAD</Text>
                    </View>
                </View>
                <View style={s.summaryRight}>
                    <Text style={s.summaryPeriod} numberOfLines={1}>{summaryPeriod}</Text>
                    <Text style={s.summaryCount}>{filtered.length} ventes</Text>
                </View>
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Date ou montant..."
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
                <TouchableOpacity
                    onPress={openFilters}
                    accessibilityRole="button"
                    accessibilityLabel="Filtres des ventes"
                    style={s.filterButton}
                >
                    <Ionicons name="options-outline" size={scaleSize(18)} color={activeFilter ? colors.primary : colors.textSecondary} />
                    {activeFilter && <View style={[s.filterDot, { backgroundColor: colors.primary }]} />}
                </TouchableOpacity>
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
                    stickyHeaderIndices={stickyMonthHeaders}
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
                                {searchText || activeFilter ? 'Aucune vente trouvée' : 'Aucune vente enregistrée'}
                            </Text>
                            {(searchText || activeFilter) ? (
                                <TouchableOpacity onPress={resetFilters} style={s.emptyReset}>
                                    <Text style={[s.emptyResetText, { color: colors.primary }]}>Réinitialiser recherche et filtres</Text>
                                </TouchableOpacity>
                            ) : canCreate ? <Text style={s.emptySub}>Commencez par créer une vente</Text> : null}
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(8), paddingBottom: scaleSize(100), width: '100%', maxWidth: isTablet ? 800 : undefined, alignSelf: 'center' },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {/* FAB visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => goToForm('create', null)}
                accessibilityLabel="Nouvelle vente"
            />

            <Modal visible={filtersVisible} transparent animationType="slide" onRequestClose={() => setFiltersVisible(false)} statusBarTranslucent>
                <View style={s.sheetOverlay}>
                    <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={() => setFiltersVisible(false)} accessibilityLabel="Fermer les filtres" />
                    <View style={s.filterSheet}>
                        <View style={s.sheetHandle} />
                        <View style={s.sheetHeader}>
                            <Text style={s.sheetTitle}>Filtres des ventes</Text>
                            <TouchableOpacity onPress={() => setFiltersVisible(false)} accessibilityLabel="Fermer">
                                <Ionicons name="close" size={scaleSize(22)} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={s.filterContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        <Text style={s.filterSectionTitle}>Période</Text>
                        <View style={s.choiceWrap}>
                            {presetChoices.map(choice => (
                                <TouchableOpacity key={choice.key} onPress={() => setPreset(choice.key)} style={[s.choice, draftFilters.preset === choice.key && s.choiceActive]}>
                                    <Text style={[s.choiceText, draftFilters.preset === choice.key && s.choiceTextActive]}>{choice.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        {draftFilters.preset === 'custom' && (
                            <View style={s.dateFilterRow}>
                                {['startDate', 'endDate'].map((key, index) => (
                                    <TouchableOpacity key={key} onPress={() => setDatePicker(key)} style={s.dateFilter} accessibilityRole="button" accessibilityLabel={index === 0 ? 'Choisir la date de début' : 'Choisir la date de fin'}>
                                        <Text style={s.dateFilterLabel}>{index === 0 ? 'Du' : 'Au'}</Text>
                                        <Text style={s.dateFilterValue}>{draftFilters[key] ? formatDate(draftFilters[key]) : 'Sélectionner'}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                        {datePicker && (
                            <View style={s.datePickerWrap}>
                                <DateTimePicker
                                    value={draftFilters[datePicker] ? new Date(`${draftFilters[datePicker]}T12:00:00`) : new Date()}
                                    mode="date"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    onChange={(event, date) => {
                                        if (Platform.OS === 'android') setDatePicker(null);
                                        if (date) updateDate(datePicker, date);
                                    }}
                                />
                                {Platform.OS === 'ios' && <TouchableOpacity onPress={() => setDatePicker(null)}><Text style={[s.iosDone, { color: colors.primary }]}>Terminé</Text></TouchableOpacity>}
                            </View>
                        )}
                        <Text style={s.filterSectionTitle}>Mode de paiement</Text>
                        <View style={s.paymentChoices}>
                            {paymentChoices.map(choice => (
                                <TouchableOpacity key={choice.key} onPress={() => setDraftFilters(current => ({ ...current, payment: choice.key }))} style={[s.paymentChoice, draftFilters.payment === choice.key && s.choiceActive]}>
                                    <Text style={[s.choiceText, draftFilters.payment === choice.key && s.choiceTextActive]}>{choice.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={s.filterSectionTitle}>Ordre</Text>
                        <View style={s.paymentChoices}>
                            {[{ key: 'desc', label: 'Plus récentes' }, { key: 'asc', label: 'Plus anciennes' }].map(choice => (
                                <TouchableOpacity key={choice.key} onPress={() => setDraftFilters(current => ({ ...current, sort: choice.key }))} style={[s.sortChoice, draftFilters.sort === choice.key && s.choiceActive]}>
                                    <Text style={[s.choiceText, draftFilters.sort === choice.key && s.choiceTextActive]}>{choice.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        </ScrollView>
                        <View style={s.sheetActions}>
                            <TouchableOpacity onPress={resetFilters} style={s.resetButton}><Text style={[s.resetText, { color: colors.textSecondary }]}>Réinitialiser</Text></TouchableOpacity>
                            <TouchableOpacity onPress={applyFilters} style={[s.applyButton, { backgroundColor: colors.primary }]}><Text style={s.applyText}>Appliquer</Text></TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* OptionsModal avec permissions */}
            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                title="Actions de la vente"
                subtitle={selectedItem ? formatSalePeriod(selectedItem) : undefined}
                summary={selectedItem ? `${fmt(getSaleTotal(selectedItem))} MAD` : undefined}
                onView={selectedItem && canView ? () => goToForm('view', selectedItem) : null}
                onEdit={selectedItem && canEdit ? () => goToForm('edit', selectedItem) : null}
                onDelete={selectedItem && canDelete ? () => handleDeleteRequest(selectedItem) : null}
            />

            <ConfirmDeleteModal
                visible={deleteItem !== null}
                onCancel={() => { setDeleteItem(null); setDeleteError(''); }}
                onConfirm={handleDelete}
                title="Supprimer cette vente ?"
                description="La vente suivante sera définitivement supprimée."
                itemName=""
                summary={deleteItem ? {
                    title: formatSalePeriod(deleteItem),
                    amount: `${fmt(getSaleTotal(deleteItem))} MAD`,
                } : null}
                errorMessage={deleteError}
            />

            <AppMessageModal
                visible={messageModal.visible}
                title={messageModal.title}
                message={messageModal.message}
                type={messageModal.type}
                onClose={() => setMessageModal(prev => ({ ...prev, visible: false }))}
            />
        </ListScreenLayout>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    summary: {
        minHeight: scaleSize(68),
        width: '92%',
        maxWidth: isTablet ? 800 : undefined,
        alignSelf: 'center',
        marginHorizontal: 0,
        marginTop: scaleSize(8),
        paddingHorizontal: scaleSize(12),
        paddingVertical: scaleSize(9),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.card,
        borderRadius: scaleSize(13),
        borderWidth: 1,
        borderColor: colors.border,
    },
    summaryLeft: { flex: 1, minWidth: 0 },
    summaryLabel: { fontSize: scaleFont(11), color: colors.textMuted, fontWeight: '500' },
    summaryAmountRow: { flexDirection: 'row', alignItems: 'baseline', gap: scaleSize(5), marginTop: scaleSize(2) },
    summaryAmount: { fontSize: scaleFont(19), fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'], flexShrink: 1 },
    summaryCurrency: { fontSize: scaleFont(10), fontWeight: '600', color: colors.textSecondary },
    summaryRight: { alignItems: 'flex-end', maxWidth: '43%', marginLeft: scaleSize(8) },
    summaryPeriod: { fontSize: scaleFont(12), color: colors.text, fontWeight: '600' },
    summaryCount: { fontSize: scaleFont(11), color: colors.textMuted, marginTop: scaleSize(3) },

    searchWrap: {
        flexDirection: 'row',
        width: '92%',
        maxWidth: isTablet ? 800 : undefined,
        alignSelf: 'center',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: scaleSize(11),
        marginHorizontal: 0,
        marginTop: scaleSize(8),
        marginBottom: scaleSize(4),
        paddingHorizontal: scaleSize(12),
        minHeight: scaleSize(46),
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 0,
    },
    searchInput: { flex: 1, minWidth: 0, fontSize: scaleFont(13), color: colors.text, fontWeight: '500', paddingVertical: 0 },
    filterButton: { width: scaleSize(36), height: scaleSize(36), alignItems: 'center', justifyContent: 'center', marginLeft: scaleSize(4), position: 'relative' },
    filterDot: { position: 'absolute', top: scaleSize(5), right: scaleSize(4), width: scaleSize(7), height: scaleSize(7), borderRadius: scaleSize(4) },

    monthHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: scaleSize(12),
        paddingTop: scaleSize(11),
        paddingBottom: scaleSize(7),
        marginTop: scaleSize(4),
        backgroundColor: colors.background,
    },
    monthTitle: {
        fontSize: scaleFont(13),
        fontWeight: '700',
        color: colors.text,
    },
    monthCount: { fontSize: scaleFont(11), color: colors.textMuted },

    item: {
        minHeight: scaleSize(78),
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        paddingHorizontal: scaleSize(10),
        paddingVertical: scaleSize(8),
        marginHorizontal: scaleSize(4),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
    },
    info: { flex: 1, minWidth: 0 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(7), marginBottom: scaleSize(6) },
    dateBadge: { width: scaleSize(40), height: scaleSize(42), borderRadius: scaleSize(9), backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    dateDay: { fontSize: scaleFont(15), fontWeight: '700', lineHeight: scaleFont(18), color: colors.primary },
    dateMonth: { fontSize: scaleFont(9), lineHeight: scaleFont(11), fontWeight: '700', color: colors.primary },
    name: { flex: 1, minWidth: 0, fontSize: scaleFont(12), lineHeight: scaleFont(16), fontWeight: '600', color: colors.text },
    amountInline: { alignItems: 'flex-end', flexShrink: 1, minWidth: scaleSize(78), maxWidth: '42%' },
    amount: { fontSize: scaleFont(15), fontWeight: '700', fontVariant: ['tabular-nums'] },
    currency: { fontSize: scaleFont(9), color: colors.textMuted, fontWeight: '600' },
    tagRow: { flexDirection: 'row', alignItems: 'flex-start', gap: scaleSize(5), paddingLeft: scaleSize(47) },
    paymentItem: { flex: 1, minWidth: 0 },
    paymentLabel: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(3) },
    paymentName: { fontSize: scaleFont(9), color: colors.textMuted, fontWeight: '500' },
    tagTxt: { fontSize: scaleFont(10), color: colors.textSecondary, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: scaleSize(1) },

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
    emptyReset: { minHeight: scaleSize(44), justifyContent: 'center', paddingHorizontal: scaleSize(10), marginTop: scaleSize(8) },
    emptyResetText: { fontSize: scaleFont(13), fontWeight: '600' },

    sheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.48)' },
    filterSheet: { maxHeight: '92%', backgroundColor: colors.card, borderTopLeftRadius: scaleSize(20), borderTopRightRadius: scaleSize(20), paddingHorizontal: scaleSize(18), paddingTop: scaleSize(10), paddingBottom: scaleSize(28), borderWidth: 1, borderColor: colors.border },
    filterContent: { flexShrink: 1 },
    sheetHandle: { alignSelf: 'center', width: scaleSize(38), height: scaleSize(4), borderRadius: scaleSize(2), backgroundColor: colors.borderStrong, marginBottom: scaleSize(12) },
    sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleSize(12) },
    sheetTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    filterSectionTitle: { fontSize: scaleFont(12), fontWeight: '700', color: colors.text, marginTop: scaleSize(9), marginBottom: scaleSize(7) },
    choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(7) },
    choice: { minHeight: scaleSize(36), justifyContent: 'center', paddingHorizontal: scaleSize(10), borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2 },
    choiceActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    choiceText: { fontSize: scaleFont(11), fontWeight: '500', color: colors.textSecondary },
    choiceTextActive: { color: colors.primary, fontWeight: '700' },
    dateFilterRow: { flexDirection: 'row', gap: scaleSize(8), marginTop: scaleSize(8) },
    dateFilter: { flex: 1, minHeight: scaleSize(48), justifyContent: 'center', paddingHorizontal: scaleSize(10), borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2 },
    dateFilterLabel: { fontSize: scaleFont(10), color: colors.textMuted },
    dateFilterValue: { fontSize: scaleFont(12), color: colors.text, fontWeight: '600', marginTop: scaleSize(2) },
    datePickerWrap: { alignItems: 'center', backgroundColor: colors.surface2, borderRadius: scaleSize(10), marginTop: scaleSize(8), overflow: 'hidden' },
    iosDone: { fontSize: scaleFont(13), fontWeight: '700', padding: scaleSize(8) },
    paymentChoices: { flexDirection: 'row', gap: scaleSize(6) },
    paymentChoice: { flex: 1, minHeight: scaleSize(38), alignItems: 'center', justifyContent: 'center', borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2, paddingHorizontal: scaleSize(4) },
    sortChoice: { flex: 1, minHeight: scaleSize(38), alignItems: 'center', justifyContent: 'center', borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2 },
    sheetActions: { flexDirection: 'row', gap: scaleSize(10), marginTop: scaleSize(18) },
    resetButton: { minHeight: scaleSize(46), flex: 1, justifyContent: 'center', alignItems: 'center', borderRadius: scaleSize(11), borderWidth: 1, borderColor: colors.border },
    resetText: { fontSize: scaleFont(13), fontWeight: '600' },
    applyButton: { minHeight: scaleSize(46), flex: 1.2, justifyContent: 'center', alignItems: 'center', borderRadius: scaleSize(11) },
    applyText: { color: '#fff', fontSize: scaleFont(13), fontWeight: '700' },
});

export default SaleScreen;
