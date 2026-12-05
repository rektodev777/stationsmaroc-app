import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
import { getStocks } from '../../services/stockService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import ListSkeleton from '../../components/ListSkeleton';
import PartnerBadge from '../../components/PartnerBadge';

const StockScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();
    const canViewAll = hasPermission('all');

    const [stocks,     setStocks]     = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const scrollY = useRef(new Animated.Value(0)).current;

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getStocks();
            const list = data || [];
            setStocks(list);
        } catch (e) { Alert.alert('Erreur', e.message || 'Impossible de charger les stocks'); }
        finally { setLoading(false); setRefreshing(false); }
    }, []);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return q ? stocks.filter(s =>
            (s.product?.name || '').toLowerCase().includes(q) ||
            (s.location || '').toLowerCase().includes(q) ||
            (s.product?.partner?.name || '').toLowerCase().includes(q)
        ) : stocks;
    }, [stocks, searchText]);
    const handleSearch = setSearchText;

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    /* ── Quantity badge color ── */
    const qtyColor = (qty) => {
        if (qty <= 0)  return { bg: colors.dangerSoft,              txt: colors.danger  };
        if (qty <= 10) return { bg: colors.warningSoft ?? '#fff8e1', txt: colors.warning };
        return             { bg: colors.successSoft  ?? '#e6f9f0',  txt: colors.success };
    };

    const renderItem = ({ item }) => {
        const name     = item.product?.name || 'Produit sans nom';
        const initials = name.charAt(0).toUpperCase();
        const qty      = item.quantity ?? 0;
        const { bg, txt } = qtyColor(qty);

        return (
            <View style={s.item}>
                {/* Avatar */}
                <View style={[s.avatar, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[s.avatarTxt, { color: colors.primary }]}>{initials}</Text>
                </View>

                {/* Info */}
                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{name}</Text>
                    <View style={s.tagRow}>
                        {item.location ? (
                            <View style={s.tag}>
                                <Ionicons name="location-outline" size={scaleSize(11)} color={colors.textMuted} />
                                <Text style={s.tagTxt}>{item.location}</Text>
                            </View>
                        ) : null}
                        {canViewAll && item.product?.partner?.name ? <PartnerBadge name={item.product.partner.name} /> : null}
                        <View style={[s.tag, { backgroundColor: bg }]}>
                            <Ionicons name="cube-outline" size={scaleSize(11)} color={txt} />
                            <Text style={[s.tagTxt, { color: txt }]}>Qté: {qty}</Text>
                        </View>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <ListScreenLayout title="Stock" style={s.container}>

            {/* ── Stats bar ── */}
            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name="package-variant-closed" size={scaleSize(14)} color={colors.primary} />
                    <Text style={[s.statNum, { color: colors.primary }]}>{stocks.length}</Text>
                    <Text style={s.statLabel}>Total produits</Text>
                </View>
                {filtered.length !== stocks.length && (
                    <View style={[s.statChip, { backgroundColor: colors.warningSoft ?? '#fff8e1' }]}>
                        <Ionicons name="search-outline" size={scaleSize(14)} color={colors.warning} />
                        <Text style={[s.statNum, { color: colors.warning }]}>{filtered.length}</Text>
                        <Text style={s.statLabel}>Résultats</Text>
                    </View>
                )}
            </View>

            {/* ── Search ── */}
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

            {/* ── List ── */}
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
                                <MaterialCommunityIcons name="package-variant-closed-remove" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucun stock'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Aucun produit en stock'}</Text>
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
        flexDirection: 'row', gap: scaleSize(10),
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

    empty:      { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon:  { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub:   { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },
});

export default StockScreen;
