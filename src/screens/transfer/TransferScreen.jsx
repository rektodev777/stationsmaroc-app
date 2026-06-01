import React, { useState, useCallback, useMemo } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, SafeAreaView,
    ActivityIndicator, TextInput, RefreshControl, Alert,
    StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getTransfers, deleteTransfer } from '../../services/transferService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../theme/theme';
import Header from '../../components/Header';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { PAYMENT_MODES } from '../../constants';

const MODE_ICON = {
    cash:   'cash-outline',
    bank:   'bank-outline',
    cheque: 'document-text-outline',
    card:   'card-outline',
};

const TransferScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [transfers,   setTransfers]   = useState([]);
    const [loading,     setLoading]     = useState(true);
    const [refreshing,  setRefreshing]  = useState(false);
    const [searchText,  setSearchText]  = useState('');
    const [deleteItem,  setDeleteItem]  = useState(null);

    const canManage = hasPermission('transfers');

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const result = await getTransfers();
            if (result.success) {
                const list = Array.isArray(result.data) ? result.data : [];
                const sorted = list.sort((a, b) => new Date(b.date || b.created_at) - new Date(a.date || a.created_at));
                setTransfers(sorted);
            } else {
                Alert.alert('Erreur', result.message || 'Impossible de charger les transferts');
            }
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() =>
        transfers.filter(t => {
            const q = searchText.toLowerCase();
            const amount = (t.amount || '').toString();
            const note = (t.note || t.notes || '').toLowerCase();
            return amount.includes(q) || note.includes(q);
        }), [transfers, searchText]);

    const goToForm = (mode, transfer) => {
        navigation.navigate('TransferForm', { mode, transferId: transfer ? transfer.id : null });
    };

    const handleDelete = async () => {
        try {
            const result = await deleteTransfer(deleteItem.id);
            if (result.success) {
                setDeleteItem(null);
                fetchData();
            } else {
                Alert.alert('Erreur', result.message || 'Échec de la suppression');
            }
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const formatDate = (d) => {
        if (!d) return '';
        const date = new Date(d);
        return date.getDate().toString().padStart(2, '0') + '/' +
               (date.getMonth() + 1).toString().padStart(2, '0') + '/' +
               date.getFullYear();
    };

    const totalAmount = useMemo(() =>
        transfers.reduce((s, t) => s + parseFloat(t.amount || 0), 0),
        [transfers]
    );

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const pm = PAYMENT_MODES.find(m => m.value === item.payment_mode);
        const note = item.note || item.notes || '';

        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => goToForm('view', item)}
                activeOpacity={0.75}
            >
                <View style={[s.cardAccent, { backgroundColor: colors.primary }]} />

                <View style={s.cardBody}>
                    <View style={s.cardRow}>
                        <View style={[s.avatar, { backgroundColor: colors.primary + '18' }]}>
                            <MaterialCommunityIcons name="bank-transfer" size={scaleSize(22)} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.amountLabel}>Transfert</Text>
                            {note ? (
                                <Text style={s.noteText} numberOfLines={1}>{note}</Text>
                            ) : null}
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
                            <Text style={s.metaText}>{formatDate(item.date || item.created_at)}</Text>
                        </View>
                        {pm ? (
                            <View style={s.metaChip}>
                                <Ionicons name={MODE_ICON[pm.value] || 'ellipse-outline'} size={scaleSize(12)} color={colors.textMuted} />
                                <Text style={s.metaText}>{pm.label}</Text>
                            </View>
                        ) : null}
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
            <Header title="Transferts" showBackButton />

            <View style={s.statsBar}>
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: colors.primary }]}>{transfers.length}</Text>
                    <Text style={s.statLabel}>Transferts</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: colors.primary }]}>{fmt(totalAmount)}</Text>
                    <Text style={s.statLabel}>Total MAD</Text>
                </View>
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(18)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher par montant, notes..."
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
                    keyExtractor={item => item.id?.toString()}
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
                                <MaterialCommunityIcons name="bank-transfer-off" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucun transfert'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer un transfert'}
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
                itemName={deleteItem ? `Transfert du ${formatDate(deleteItem.date)}` : ''}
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
    statDivider: { width: 1, backgroundColor: colors.border, marginVertical: scaleSize(4) },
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
    avatar: {
        width: scaleSize(40), height: scaleSize(40),
        borderRadius: scaleSize(12), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    amountLabel: { fontSize: scaleFont(15), fontWeight: '700', color: colors.text },
    noteText:    { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(2) },
    amount:      { fontSize: scaleFont(17), fontWeight: '800' },
    currency:    { fontSize: scaleFont(11), color: colors.textMuted },
    metaChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2, borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(4),
        marginRight: scaleSize(6), gap: scaleSize(4),
    },
    metaText:    { fontSize: scaleFont(11), color: colors.textMuted },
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

export default TransferScreen;
