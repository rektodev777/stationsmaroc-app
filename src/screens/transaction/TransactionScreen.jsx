import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl, Alert, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getTransactions, deleteTransaction } from '../../services/transactionService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import ListSkeleton from '../../components/ListSkeleton';

const PAYMENT_COLORS = {
    espece: { color: '#059669', bg: '#D1FAE5' },
    cheque: { color: '#1A56DB', bg: '#DBEAFE' },
    virement: { color: '#D97706', bg: '#FEF3C7' },
};

const TransactionScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('transactions.create') || hasPermission('all');
    const canView = hasPermission('transactions.show') || hasPermission('all');
    const canEdit = hasPermission('transactions.edit') || hasPermission('all');
    const canDelete = hasPermission('transactions.destroy') || hasPermission('all');

    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getTransactions(navigation);
            const sorted = (data || []).sort((a, b) => new Date(b.date) - new Date(a.date));
            setTransactions(sorted);
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() =>
        transactions.filter(t => {
            const customerName = (t.customer && t.customer.name) || '';
            const amount = parseFloat(t.amount || 0).toFixed(2);
            return customerName.toLowerCase().includes(searchText.toLowerCase()) ||
                amount.includes(searchText.toLowerCase());
        }), [transactions, searchText]);

    const totalAmount = useMemo(() =>
        transactions.reduce((s, t) => s + parseFloat(t.amount || 0), 0), [transactions]);

    const goToForm = (mode, transaction) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('TransactionForm', { mode, transactionId: transaction ? transaction.id : null });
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
            await deleteTransaction(deleteItem.id, navigation);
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
        const customerName = (item.customer && item.customer.name) || 'Client inconnu';
        const pc = PAYMENT_COLORS[item.payment_mode] || { color: colors.textMuted, bg: colors.surface2 };

        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                <View style={[s.cardAccent, { backgroundColor: pc.color }]} />

                <View style={s.cardBody}>
                    {/* Ligne 1: Avatar + Nom + Montant */}
                    <View style={s.cardRow}>
                        <View style={[s.customerAvatar, { backgroundColor: colors.primary + '18' }]}>
                            <Text style={[s.customerLetter, { color: colors.primary }]}>
                                {customerName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <Text style={s.customerName} numberOfLines={1}>{customerName}</Text>
                        <Text style={[s.amount, { color: colors.primary }]}>
                            {fmt(item.amount)} MAD
                        </Text>
                    </View>

                    {/* Ligne 2: Badges */}
                    <View style={[s.cardRow, { marginTop: scaleSize(6) }]}>
                        <View style={s.metaChip}>
                            <Ionicons name="calendar-outline" size={scaleSize(10)} color={colors.textMuted} />
                            <Text style={s.metaText}>{formatDate(item.date)}</Text>
                        </View>
                        <View style={[s.paymentBadge, { backgroundColor: pc.bg }]}>
                            <Text style={[s.paymentText, { color: pc.color }]}>
                                {item.payment_mode === 'espece' ? 'Espèce' :
                                    item.payment_mode === 'cheque' ? 'Chèque' :
                                        item.payment_mode === 'virement' ? 'Virement' : item.payment_mode}
                            </Text>
                        </View>
                        <View style={[s.typeBadge, { backgroundColor: colors.successSoft }]}>
                            <Text style={[s.typeText, { color: colors.success }]}>Crédit</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Crédits" showBackButton />

            {/* Stats compactes */}
            <View style={s.statsBar}>
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: colors.primary }]}>{transactions.length}</Text>
                    <Text style={s.statLabel}>Total</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: '#059669' }]}>{fmt(totalAmount)}</Text>
                    <Text style={s.statLabel}>Montant total</Text>
                </View>
            </View>

            {/* Search compact */}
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
                                <MaterialCommunityIcons name="credit-card-outline" size={scaleSize(32)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucun crédit'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer un crédit'}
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
                itemName={deleteItem && deleteItem.customer ? deleteItem.customer.name : ''}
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
    statDivider: {
        width: 1,
        backgroundColor: colors.border,
    },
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
        marginBottom: scaleSize(8),
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },
    cardAccent: { width: scaleSize(3) },
    cardBody: { flex: 1, padding: scaleSize(10) },
    cardRow: { flexDirection: 'row', alignItems: 'center' },

    // Avatar plus petit
    customerAvatar: {
        width: scaleSize(32),
        height: scaleSize(32),
        borderRadius: scaleSize(8),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scaleSize(8),
    },
    customerLetter: { fontSize: scaleFont(14), fontWeight: '800' },
    customerName: {
        flex: 1,
        fontSize: scaleFont(13),
        fontWeight: '600',
        color: colors.text,
        marginRight: scaleSize(6),
    },
    amount: {
        fontSize: scaleFont(14),
        fontWeight: '700',
    },

    // Badges plus compacts
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(4),
        paddingHorizontal: scaleSize(6),
        paddingVertical: scaleSize(2),
        marginRight: scaleSize(4),
        gap: scaleSize(3),
    },
    metaText: { fontSize: scaleFont(10), color: colors.textMuted },
    paymentBadge: {
        borderRadius: scaleSize(12),
        paddingHorizontal: scaleSize(8),
        paddingVertical: scaleSize(2),
        marginRight: scaleSize(4),
    },
    paymentText: { fontSize: scaleFont(9), fontWeight: '600' },
    typeBadge: {
        borderRadius: scaleSize(12),
        paddingHorizontal: scaleSize(8),
        paddingVertical: scaleSize(2),
        marginLeft: 'auto',
    },
    typeText: { fontSize: scaleFont(9), fontWeight: '600' },

    // Empty state
    empty: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
        paddingTop: scaleSize(40),
    },
    emptyIcon: {
        width: scaleSize(60), height: scaleSize(60), borderRadius: scaleSize(30),
        justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(12),
    },
    emptyTitle: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(4) },
});

export default TransactionScreen;