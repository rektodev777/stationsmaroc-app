import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, SectionList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import { getCharges, deleteCharge } from '../../services/chargeService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';

const formatCurrency = (value) => {
    const amount = parseFloat(value);
    if (isNaN(amount)) return 'N/A';
    return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);
};

const PAYMENT_ICONS = {
    espece: 'cash-outline',
    cheque: 'document-text-outline',
    virement: 'swap-horizontal-outline',
    carte: 'card-outline',
};

const PAYMENT_LABELS = {
    espece: 'Espèce',
    cheque: 'Chèque',
    virement: 'Virement',
    carte: 'Carte',
};

const ChargeScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { user: currentUser, hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('charges.store') || hasPermission('all');
    const canView = hasPermission('charges.show') || hasPermission('all');
    const canEdit = hasPermission('charges.edit') || hasPermission('all');
    const canDelete = hasPermission('charges.destroy') || hasPermission('all');
    const canViewAll = hasPermission('all'); // 🔥 Pour afficher le partenaire

    const [charges, setCharges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [deleteItem, setDeleteItem] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const scrollY = useRef(new Animated.Value(0)).current;

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const chargesData = await getCharges(navigation);
            const sorted = (chargesData || []).sort((a, b) => new Date(b.date) - new Date(a.date));
            setCharges(sorted);
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
        finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    /* ── Filtered + sections ── */
    const filtered = useMemo(() =>
        charges.filter(item =>
            (item.commentaire || '').toLowerCase().includes(searchText.toLowerCase()) ||
            (item.montant || '').toString().includes(searchText) ||
            (item.user?.name || '').toLowerCase().includes(searchText.toLowerCase())
        ), [charges, searchText]);

    const totalFiltered = useMemo(() =>
        filtered.reduce((sum, c) => sum + (parseFloat(c.montant) || 0), 0),
        [filtered]);

    const sections = useMemo(() => {
        const grouped = filtered.reduce((acc, charge) => {
            const key = new Date(charge.date).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' });
            if (!acc[key]) acc[key] = [];
            acc[key].push(charge);
            return acc;
        }, {});
        return Object.keys(grouped).map(title => ({ title, data: grouped[title] }));
    }, [filtered]);

    const navigateToForm = (mode, charge = null) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('ChargeForm', { mode, chargeId: charge?.id });
    };

    const openOptions = (item) => {
        // 🔥 Ne permettre l'ouverture que si l'utilisateur a la permission de voir
        if (canView) {
            setSelectedItem(item);
            setOptionsVisible(true);
        }
    };

    const handleDeleteRequest = (item) => {
        setOptionsVisible(false);
        setDeleteItem(item);
    };

    const handleDelete = async () => {
        try {
            await deleteCharge(deleteItem.id);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    /* ── Section header ── */
    const renderSectionHeader = ({ section: { title, data } }) => {
        const sectionTotal = data.reduce((sum, c) => sum + (parseFloat(c.montant) || 0), 0);
        return (
            <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>{title}</Text>
                <Text style={[s.sectionTotal, { color: colors.danger }]}>- {formatCurrency(sectionTotal)}</Text>
            </View>
        );
    };

    /* ── Item ── */
    const renderItem = ({ item }) => {
        const date = new Date(item.date);
        const day = date.getDate().toString().padStart(2, '0');
        const month = date.toLocaleDateString('fr-FR', { month: 'short' }).toUpperCase().replace('.', '');
        const payIcon = PAYMENT_ICONS[item.payment_mode] || 'cash-outline';
        const payLabel = PAYMENT_LABELS[item.payment_mode] || item.payment_mode;

        return (
            <TouchableOpacity
                style={s.item}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                {/* Date avatar */}
                <View style={[s.dateBox, { backgroundColor: colors.dangerSoft }]}>
                    <Text style={[s.dateDay, { color: colors.danger }]}>{day}</Text>
                    <Text style={[s.dateMonth, { color: colors.danger }]}>{month}</Text>
                </View>

                {/* Info */}
                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{item.commentaire || 'Sans commentaire'}</Text>
                    <View style={s.tagRow}>
                        {item.user?.name ? (
                            <View style={s.tag}>
                                <Ionicons name="person-outline" size={scaleSize(11)} color={colors.primary} />
                                <Text style={[s.tagTxt, { color: colors.primary }]}>{item.user.name}</Text>
                            </View>
                        ) : null}
                        <View style={s.tag}>
                            <Ionicons name={payIcon} size={scaleSize(11)} color={colors.textMuted} />
                            <Text style={s.tagTxt}>{payLabel}</Text>
                        </View>

                        {/* 🔥 Partenaire visible uniquement si l'utilisateur a la permission 'all' */}
                        {canViewAll && item.partner ? (
                            <View style={s.tag}>
                                <Ionicons name="business-outline" size={scaleSize(11)} color={colors.primary} />
                                <Text style={[s.tagTxt, { color: colors.primary }]}>{item.partner.name}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>

                {/* Amount */}
                <Text style={[s.amount, { color: colors.danger }]}>- {formatCurrency(item.montant)}</Text>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Charges" showBackButton />

            {/* ── Stats bar ── */}
            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.dangerSoft }]}>
                    <MaterialCommunityIcons name="receipt" size={scaleSize(14)} color={colors.danger} />
                    <Text style={[s.statNum, { color: colors.danger }]}>{filtered.length}</Text>
                    <Text style={s.statLabel}>Charges</Text>
                </View>
                <View style={[s.statChip, { backgroundColor: colors.dangerSoft }]}>
                    <Ionicons name="trending-down-outline" size={scaleSize(14)} color={colors.danger} />
                    <Text style={[s.statNum, { color: colors.danger }]}>{formatCurrency(totalFiltered)}</Text>
                    <Text style={s.statLabel}>Total</Text>
                </View>
            </View>

            {/* ── Search ── */}
            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={[s.searchInput, { color: colors.text }]}
                    placeholder="Rechercher montant, commentaire..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={setSearchText}
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText('')}>
                        <Ionicons name="close-circle" size={scaleSize(17)} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {/* ── List ── */}
            {loading ? (
                <ListSkeleton />
            ) : (
                <SectionList
                    sections={sections}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderItem}
                    renderSectionHeader={renderSectionHeader}
                    stickySectionHeadersEnabled
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(); }}
                            colors={[colors.primary]}
                            tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={() => (
                        <View style={s.empty}>
                            <View style={[s.emptyIcon, { backgroundColor: colors.dangerSoft }]}>
                                <MaterialCommunityIcons name="receipt-text-remove" size={scaleSize(34)} color={colors.danger} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucune charge'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Aucune charge enregistrée'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(90) },
                        sections.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {/* ── FAB ── 🔥 Visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => navigateToForm('create')}
            />

            {/* ── OptionsModal ── 🔥 Avec permissions */}
            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem && canView ? () => navigateToForm('view', selectedItem) : null}
                onEdit={selectedItem && canEdit ? () => navigateToForm('edit', selectedItem) : null}
                onDelete={selectedItem && canDelete ? () => handleDeleteRequest(selectedItem) : null}
            />

            <ConfirmDeleteModal
                visible={deleteItem !== null}
                onCancel={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                itemName={deleteItem ? deleteItem.commentaire : ''}
            />
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    statsBar: {
        flexDirection: 'row', gap: scaleSize(10),
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
    },
    statChip: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(6),
        borderRadius: scaleSize(10), paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
    },
    statNum: { fontSize: scaleFont(15), fontWeight: '800' },
    statLabel: { fontSize: scaleFont(12), color: colors.textMuted, fontWeight: '500' },

    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(12),
        marginHorizontal: scaleSize(16), marginBottom: scaleSize(8),
        paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(10),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    searchInput: { flex: 1, fontSize: scaleFont(14) },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    sectionHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: colors.background,
        paddingVertical: scaleSize(8), paddingHorizontal: scaleSize(4),
        marginBottom: scaleSize(4),
    },
    sectionTitle: { fontSize: scaleFont(13), fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
    sectionTotal: { fontSize: scaleFont(13), fontWeight: '700' },

    item: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(14),
        padding: scaleSize(14), marginBottom: scaleSize(8),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    dateBox: {
        width: scaleSize(46), height: scaleSize(46), borderRadius: scaleSize(10),
        justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12),
    },
    dateDay: { fontSize: scaleFont(17), fontWeight: '800', lineHeight: scaleFont(20) },
    dateMonth: { fontSize: scaleFont(10), fontWeight: '700' },
    info: { flex: 1 },
    name: { fontSize: scaleFont(15), fontWeight: '600', color: colors.text, marginBottom: scaleSize(4) },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5) },
    tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface2, borderRadius: scaleSize(6), paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(2), gap: scaleSize(3) },
    tagTxt: { fontSize: scaleFont(11), color: colors.textMuted },
    amount: { fontSize: scaleFont(14), fontWeight: '700', marginLeft: scaleSize(8) },

    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },

});

export default ChargeScreen;