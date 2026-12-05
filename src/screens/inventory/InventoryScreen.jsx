import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
import { getInventories, updateInventory } from '../../services/inventoryService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import ListSkeleton from '../../components/ListSkeleton';
import PartnerBadge from '../../components/PartnerBadge';

const QTY_ADJUSTMENTS = [1, 5, 10, 50];

const InventoryScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [inventories, setInventories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [updatingId, setUpdatingId] = useState(null);
    const scrollY = useRef(new Animated.Value(0)).current;

    const canEdit = hasPermission('inventories');
    const canViewAll = hasPermission('all');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getInventories();
            const list = (data || []).slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'fr', { sensitivity: 'base', numeric: true }));
            setInventories(list);
        } catch (e) { Alert.alert('Erreur', e.message || 'Impossible de charger les inventaires'); }
        finally { setLoading(false); setRefreshing(false); }
    }, []);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return q ? inventories.filter(i =>
            (i.name || '').toLowerCase().includes(q) ||
            (i.partner?.name || '').toLowerCase().includes(q)
        ) : inventories;
    }, [inventories, searchText]);
    const handleSearch = setSearchText;

    const handleUpdate = async (item, delta) => {
        const newQty = (Number(item.litre) || 0) + delta;
        if (newQty < 0) return;
        setUpdatingId(item.id);
        try {
            await updateInventory(item.id, { litre: newQty });
            const updated = inventories.map(i =>
                i.id === item.id ? { ...i, litre: String(newQty) } : i
            );
            setInventories(updated);
        } catch (e) {
            Alert.alert('Erreur', e.message || 'Impossible de mettre à jour');
        } finally {
            setUpdatingId(null);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const qtyColor = (qty) => {
        if (qty <= 0)  return { bg: colors.dangerSoft, txt: colors.danger };
        return { bg: colors.successSoft ?? '#e6f9f0', txt: colors.success };
    };

    const needsRestock = (item) => Number(item.litre ?? 0) <= 0;

    const renderItem = ({ item }) => {
        const name = item.name || 'Borne sans nom';
        const initials = name.charAt(0).toUpperCase();
        const qty = Number(item.litre ?? 0);
        const { bg, txt } = qtyColor(qty);
        const isLow = needsRestock(item);
        const isUpdating = updatingId === item.id;

        return (
            <View style={s.item}>
                <View style={[s.avatar, { backgroundColor: isLow ? colors.warningSoft : colors.primarySoft }]}>
                    <Text style={[s.avatarTxt, { color: isLow ? colors.warning : colors.primary }]}>{initials}</Text>
                </View>

                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{name}</Text>
                    <View style={s.tagRow}>
                        {canViewAll && item.partner?.name ? <PartnerBadge name={item.partner.name} /> : null}
                        <View style={[s.tag, { backgroundColor: bg }]}>
                            <Ionicons name="speedometer-outline" size={scaleSize(11)} color={txt} />
                            <Text style={[s.tagTxt, { color: txt }]}>{qty.toLocaleString('fr-FR')} L</Text>
                        </View>
                    </View>
                    {isLow && (
                        <View style={s.alertRow}>
                            <Ionicons name="alert-circle" size={scaleSize(12)} color={colors.warning} />
                            <Text style={s.alertText}>Stock insuffisant</Text>
                        </View>
                    )}
                </View>

                {canEdit && (
                    <View style={s.qtyActions}>
                        <TouchableOpacity
                            style={[s.qtyBtn, { backgroundColor: colors.dangerSoft }]}
                            onPress={() => handleUpdate(item, -1)}
                            disabled={isUpdating || qty <= 0}
                        >
                            <Ionicons name="remove" size={scaleSize(16)} color={colors.danger} />
                        </TouchableOpacity>
                        {isUpdating ? (
                            <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: scaleSize(4) }} />
                        ) : (
                            <View style={s.qtyPresets}>
                                {QTY_ADJUSTMENTS.map(adj => (
                                    <TouchableOpacity
                                        key={adj}
                                        style={[s.qtyPreset, { backgroundColor: colors.primarySoft }]}
                                        onPress={() => handleUpdate(item, adj)}
                                        disabled={isUpdating}
                                    >
                                        <Text style={[s.qtyPresetTxt, { color: colors.primary }]}>+{adj} L</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </View>
                )}
            </View>
        );
    };

    const restockCount = inventories.filter(needsRestock).length;

    return (
        <ListScreenLayout title="Inventaire" style={s.container}>

            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name="clipboard-list" size={scaleSize(14)} color={colors.primary} />
                    <Text style={[s.statNum, { color: colors.primary }]}>{inventories.length}</Text>
                    <Text style={s.statLabel}>Total bornes</Text>
                </View>
                <View style={[s.statChip, { backgroundColor: restockCount > 0 ? colors.warningSoft : colors.successSoft }]}>
                    <MaterialCommunityIcons name="bell-ring-outline" size={scaleSize(14)} color={restockCount > 0 ? colors.warning : colors.success} />
                    <Text style={[s.statNum, { color: restockCount > 0 ? colors.warning : colors.success }]}>{restockCount}</Text>
                    <Text style={s.statLabel}>Compteurs à zéro</Text>
                </View>
                {filtered.length !== inventories.length && (
                    <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                        <Ionicons name="search-outline" size={scaleSize(14)} color={colors.primary} />
                        <Text style={[s.statNum, { color: colors.primary }]}>{filtered.length}</Text>
                        <Text style={s.statLabel}>Résultats</Text>
                    </View>
                )}
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={[s.searchInput, { color: colors.text }]}
                    placeholder="Rechercher un produit..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={handleSearch}
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => handleSearch('')}>
                        <Ionicons name="close-circle" size={scaleSize(17)} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <ListSkeleton />
            ) : (
                <Animated.FlatList
                    data={filtered}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderItem}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: false }
                    )}
                    scrollEventThrottle={16}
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
                            <View style={[s.emptyIcon, { backgroundColor: colors.primarySoft }]}>
                                <MaterialCommunityIcons name="clipboard-remove-outline" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucune borne'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Aucune borne à afficher'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(40) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}
        </ListScreenLayout>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    statsBar: {
        flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(8),
        paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
    },
    statChip: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(6),
        borderRadius: scaleSize(10), paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
    },
    statNum:   { fontSize: scaleFont(15), fontWeight: '800' },
    statLabel: { fontSize: scaleFont(12), color: colors.textMuted, fontWeight: '500' },

    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(12),
        marginHorizontal: scaleSize(16), marginBottom: scaleSize(8),
        paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(10),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    searchInput: { flex: 1, fontSize: scaleFont(14) },
    loader:      { flex: 1, justifyContent: 'center', alignItems: 'center' },

    item: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(14),
        padding: scaleSize(14), marginBottom: scaleSize(8),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    avatar:    { width: scaleSize(44), height: scaleSize(44), borderRadius: scaleSize(22), justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12) },
    avatarTxt: { fontWeight: '800', fontSize: scaleFont(18) },
    info:      { flex: 1 },
    name:      { fontSize: scaleFont(15), fontWeight: '600', color: colors.text, marginBottom: scaleSize(4) },
    tagRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5) },
    tag:       { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface2, borderRadius: scaleSize(6), paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(2), gap: scaleSize(3) },
    tagTxt:    { fontSize: scaleFont(11), color: colors.textMuted },
    alertRow:  { flexDirection: 'row', alignItems: 'center', gap: scaleSize(4), marginTop: scaleSize(4) },
    alertText: { fontSize: scaleFont(11), color: colors.warning, fontWeight: '600' },

    qtyActions: { alignItems: 'center', marginLeft: scaleSize(8), gap: scaleSize(4) },
    qtyBtn: {
        width: scaleSize(32), height: scaleSize(32), borderRadius: scaleSize(16),
        justifyContent: 'center', alignItems: 'center',
    },
    qtyPresets: { flexDirection: 'column', gap: scaleSize(3) },
    qtyPreset: {
        borderRadius: scaleSize(6), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(2),
    },
    qtyPresetTxt: { fontSize: scaleFont(10), fontWeight: '700' },

    empty:      { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon:  { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub:   { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },
});

export default InventoryScreen;
