import React, { useState, useCallback, useRef } from 'react';
import {
    View, Text, FlatList, StyleSheet, SafeAreaView,
    ActivityIndicator, TextInput, RefreshControl,
    TouchableOpacity, Alert, Animated, Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import { getBornes, deleteBorne } from '../../services/borneService';
import { useAppTheme } from '../../theme/theme';

const { width: SW } = Dimensions.get('window');

const BorneScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();

    const [bornes,     setBornes]     = useState([]);
    const [filtered,   setFiltered]   = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const scrollY = useRef(new Animated.Value(0)).current;

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getBornes(navigation);
            const list = data || [];
            setBornes(list);
            setFiltered(list);
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally { setLoading(false); setRefreshing(false); }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const handleSearch = (text) => {
        setSearchText(text);
        if (!text.trim()) { setFiltered(bornes); return; }
        const q = text.toLowerCase();
        setFiltered(bornes.filter(b =>
            (b.name || '').toLowerCase().includes(q)
        ));
    };

    const handleDelete = (item) => {
        Alert.alert('Supprimer', `Supprimer la borne "${item.name}" ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer', style: 'destructive', onPress: async () => {
                    try { await deleteBorne(item.id, navigation); fetchData(); }
                    catch (e) { Alert.alert('Erreur', e.message); }
                }
            },
        ]);
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const initials = (item.name || 'B').charAt(0).toUpperCase();
        const litre    = parseFloat(item.litre || 0)
            .toFixed(2)
            .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

        return (
            <View style={s.item}>
                {/* Avatar */}
                <View style={[s.avatar, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[s.avatarTxt, { color: colors.primary }]}>{initials}</Text>
                </View>

                {/* Info */}
                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                    <View style={s.tagRow}>
                        <View style={s.tag}>
                            <Ionicons name="water-outline" size={scaleSize(11)} color={colors.textMuted} />
                            <Text style={s.tagTxt}>{litre} L</Text>
                        </View>
                        <View style={[
                            s.tag,
                            { backgroundColor: item.active ? colors.successSoft ?? '#e6f9f0' : colors.dangerSoft },
                        ]}>
                            <View style={[
                                s.statusDot,
                                { backgroundColor: item.active ? colors.success : colors.danger },
                            ]} />
                            <Text style={[
                                s.tagTxt,
                                { color: item.active ? colors.success : colors.danger },
                            ]}>
                                {item.active ? 'Active' : 'Inactive'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Actions */}
                <View style={s.actions}>
                    <TouchableOpacity
                        style={[s.actionBtn, { backgroundColor: colors.primarySoft }]}
                        onPress={() => navigation.navigate('BorneForm', { mode: 'edit', borneId: item.id })}
                    >
                        <Ionicons name="pencil-outline" size={scaleSize(15)} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[s.actionBtn, { backgroundColor: colors.dangerSoft }]}
                        onPress={() => handleDelete(item)}
                    >
                        <Ionicons name="trash-outline" size={scaleSize(15)} color={colors.danger} />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Bornes" showBackButton />

            {/* ── Stats bar ── */}
            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name="gas-station" size={scaleSize(14)} color={colors.primary} />
                    <Text style={[s.statNum, { color: colors.primary }]}>{bornes.length}</Text>
                    <Text style={s.statLabel}>Total bornes</Text>
                </View>
                {filtered.length !== bornes.length && (
                    <View style={[s.statChip, { backgroundColor: colors.warningSoft }]}>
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
                    placeholder="Rechercher une borne..."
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
                <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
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
                                <MaterialCommunityIcons name="gas-station-off" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucune borne'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Ajoutez votre première borne'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(90) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {/* ── FAB ── */}
            <TouchableOpacity
                style={[s.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('BorneForm', { mode: 'create' })}
            >
                <Ionicons name="add" size={scaleSize(26)} color="#fff" />
            </TouchableOpacity>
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
    statusDot: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3) },
    actions:   { flexDirection: 'row', gap: scaleSize(7) },
    actionBtn: { width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(9), justifyContent: 'center', alignItems: 'center' },

    empty:      { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon:  { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub:   { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },

    fab: {
        position: 'absolute', bottom: scaleSize(24), right: scaleSize(20),
        width: scaleSize(54), height: scaleSize(54), borderRadius: scaleSize(27),
        justifyContent: 'center', alignItems: 'center',
        elevation: 6, shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
    },
});

export default BorneScreen;