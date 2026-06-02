import React, { useState, useCallback, useMemo } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, SafeAreaView,
    ActivityIndicator, TextInput, RefreshControl, Alert,
    StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getTransactions, deleteTransaction } from '../../services/transactionService';
import { useAuth } from '../../context/AuthContext';
import { TRANSACTION_NATURES } from '../../constants';
import { useAppTheme } from '../../theme/theme';
import Header from '../../components/Header';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';

const NATURE_COLORS = {
    achat: { color: '#DC2626', bg: '#FEE2E2' },
    vente: { color: '#059669', bg: '#D1FAE5' },
    charge: { color: '#D97706', bg: '#FEF3C7' },
    transfert: { color: '#1A56DB', bg: '#DBEAFE' },
    paiement: { color: '#7C3AED', bg: '#EDE9FE' },
    credit: { color: '#0891B2', bg: '#CFFAFE' },
    remboursement: { color: '#16A34A', bg: '#DCFCE7' },
};

const TransactionScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [transactions,  setTransactions]  = useState([]);
    const [loading,       setLoading]       = useState(true);
    const [refreshing,    setRefreshing]    = useState(false);
    const [searchText,    setSearchText]    = useState('');
    const [deleteItem,    setDeleteItem]    = useState(null);

    const canManage = hasPermission('transactions');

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
                amount.toLowerCase().includes(searchText.toLowerCase());
        }), [transactions, searchText]);

    const totalAmount = useMemo(() =>
        transactions.reduce((s, t) => s + parseFloat(t.amount || 0), 0), [transactions]);

    const goToForm = (mode, transaction) => {
        navigation.navigate('TransactionForm', { mode, transactionId: transaction ? transaction.id : null });
    };

    const handleDelete = async () => {
        try {
            await deleteTransaction(deleteItem.id, navigation);
            setDeleteItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const formatDate = (d) => {
        const date = new Date(d);
        return date.getDate().toString().padStart(2,'0') + '/' +
               (date.getMonth()+1).toString().padStart(2,'0') + '/' +
               date.getFullYear();
    };

    const getNature = (value) => TRANSACTION_NATURES.find(n => n.value === value) || { value, label: value };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const customerName = (item.customer && item.customer.name) || 'Client inconnu';
        const nature = getNature(item.nature);
        const nc = NATURE_COLORS[item.nature] || { color: colors.textMuted, bg: colors.surface2 };

        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => goToForm('view', item)}
                activeOpacity={0.75}
            >
                <View style={[s.cardAccent, { backgroundColor: nc.color }]} />

                <View style={s.cardBody}>
                    <View style={s.cardRow}>
                        <View style={[s.customerAvatar, { backgroundColor: colors.primary + '18' }]}>
                            <Text style={[s.customerLetter, { color: colors.primary }]}>
                                {customerName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.customerName} numberOfLines={1}>{customerName}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[s.amount, { color: colors.primary }]}>
                                {fmt(item.amount)}
                            </Text>
                            <Text style={s.currency}>MAD</Text>
                        </View>
                    </View>

                    <View style={[s.cardRow, { marginTop: scaleSize(10) }]}>
                        <View style={s.metaChip}>
                            <Ionicons name="calendar-outline" size={scaleSize(12)} color={colors.textMuted} />
                            <Text style={s.metaText}>{formatDate(item.date)}</Text>
                        </View>
                        <View style={[s.natureBadge, { backgroundColor: nc.bg }]}>
                            <Text style={[s.natureText, { color: nc.color }]}>{nature.label}</Text>
                        </View>
                    </View>

                    {canManage && (
                        <View style={s.actionsRow}>
                            <TouchableOpacity
                                style={[s.actionBtn, { backgroundColor: colors.primary + '12' }]}
                                onPress={() => goToForm('edit', item)}
                            >
                                <Ionicons name="pencil-outline" size={scaleSize(14)} color={colors.primary} />
                                <Text style={[s.actionText, { color: colors.primary }]}>Modifier</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[s.actionBtn, { backgroundColor: colors.danger + '12' }]}
                                onPress={() => setDeleteItem(item)}
                            >
                                <Ionicons name="trash-outline" size={scaleSize(14)} color={colors.danger} />
                                <Text style={[s.actionText, { color: colors.danger }]}>Supprimer</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Transactions" showBackButton />

            <View style={s.statsBar}>
                {[
                    { label: 'Total transactions', val: transactions.length, color: colors.primary },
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
                    placeholder="Rechercher par client, montant..."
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
                <View style={s.loader}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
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
                                <MaterialCommunityIcons name="swap-horizontal-bold" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucune transaction'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer une transaction'}
                            </Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12), paddingBottom: scaleSize(100) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {canManage && (
                <TouchableOpacity
                    style={[s.fab, { backgroundColor: colors.primary }]}
                    onPress={() => goToForm('create', null)}
                >
                    <Ionicons name="add" size={scaleSize(28)} color="#fff" />
                </TouchableOpacity>
            )}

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
    customerAvatar: {
        width: scaleSize(40), height: scaleSize(40),
        borderRadius: scaleSize(12), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    customerLetter: { fontSize: scaleFont(18), fontWeight: '800' },
    customerName:   { fontSize: scaleFont(15), fontWeight: '700', color: colors.text },
    amount:         { fontSize: scaleFont(17), fontWeight: '800' },
    currency:       { fontSize: scaleFont(11), color: colors.textMuted },
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2, borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(4),
        marginRight: scaleSize(6), gap: scaleSize(4),
    },
    metaText:    { fontSize: scaleFont(11), color: colors.textMuted },
    natureBadge: { borderRadius: scaleSize(20), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(3), marginLeft: 'auto' },
    natureText:  { fontSize: scaleFont(11), fontWeight: '700' },
    actionsRow: {
        flexDirection: 'row', gap: scaleSize(8),
        marginTop: scaleSize(10), paddingTop: scaleSize(10),
        borderTopWidth: 1, borderTopColor: colors.border,
    },
    actionBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', borderRadius: scaleSize(8),
        paddingVertical: scaleSize(7), gap: scaleSize(5),
    },
    actionText:  { fontSize: scaleFont(12), fontWeight: '600' },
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
    fab: {
        position: 'absolute', bottom: scaleSize(24), right: scaleSize(20),
        width: scaleSize(56), height: scaleSize(56), borderRadius: scaleSize(28),
        justifyContent: 'center', alignItems: 'center',
        elevation: 6, shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 8,
    },
});

export default TransactionScreen;
