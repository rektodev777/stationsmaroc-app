import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import { getCustomers, deleteCustomer } from '../../services/customerService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';

const SUBSCRIPTION_COLORS = {
    VIP: { color: '#D97706', bg: '#FEF3C7' },
    Premium: { color: '#1A56DB', bg: '#DBEAFE' },
    Basic: { color: '#6B7280', bg: '#F3F4F6' },
};

const CustomerScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [customers, setCustomers] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [deleteItem, setDeleteItem] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const scrollY = useRef(new Animated.Value(0)).current;

    const canManage = hasPermission('customers');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getCustomers(navigation);
            const list = data || [];
            setCustomers(list);
            setFiltered(list);
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally { setLoading(false); setRefreshing(false); }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const handleSearch = (text) => {
        setSearchText(text);
        if (!text.trim()) { setFiltered(customers); return; }
        const q = text.toLowerCase();
        setFiltered(customers.filter(c =>
            (c.name || '').toLowerCase().includes(q) ||
            (c.phone || '').toLowerCase().includes(q) ||
            (c.email || '').toLowerCase().includes(q) ||
            (c.company || '').toLowerCase().includes(q)
        ));
    };

    const goToForm = (mode, customer) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('CustomerForm', { mode, customer: customer || null });
    };

    const openOptions = (item) => {
        setSelectedItem(item);
        setOptionsVisible(true);
    };

    const handleDeleteRequest = (item) => {
        setOptionsVisible(false);
        setDeleteItem(item);
    };

    const handleDelete = async () => {
        try {
            await deleteCustomer(deleteItem.id, navigation);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const getBalanceBadge = (totalCredit, totalDebit) => {
        const diff = (totalCredit || 0) - (totalDebit || 0);
        if (diff > 5000) return { bg: '#D1FAE5', color: '#059669', label: `${diff.toFixed(2)} MAD` };
        if (diff >= 0) return { bg: '#FEF3C7', color: '#D97706', label: `${diff.toFixed(2)} MAD` };
        return { bg: '#FEE2E2', color: '#DC2626', label: `${diff.toFixed(2)} MAD` };
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const initials = (item.name || 'C').charAt(0).toUpperCase();
        const subColors = SUBSCRIPTION_COLORS[item.subscription] || { color: colors.textMuted, bg: colors.surface2 };

        // Calcul du solde
        const totalCredit = item.transactions?.reduce((sum, t) => sum + (t.amount || 0), 0) || 0;
        const totalDebit = item.sale_credits?.reduce((sum, s) => sum + (s.montant || 0), 0) || 0;
        const badge = getBalanceBadge(totalCredit, totalDebit);

        return (
            <TouchableOpacity style={s.item} onPress={() => openOptions(item)} activeOpacity={0.75}>
                <View style={[s.avatar, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[s.avatarTxt, { color: colors.primary }]}>{initials}</Text>
                </View>
                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                    <View style={s.tagRow}>
                        {item.company ? (
                            <View style={s.tag}>
                                <Ionicons name="business-outline" size={scaleSize(11)} color={colors.textMuted} />
                                <Text style={s.tagTxt} numberOfLines={1}>{item.company}</Text>
                            </View>
                        ) : item.phone ? (
                            <View style={s.tag}>
                                <Ionicons name="call-outline" size={scaleSize(11)} color={colors.textMuted} />
                                <Text style={s.tagTxt}>{item.phone}</Text>
                            </View>
                        ) : null}
                    </View>
                    <View style={s.tagRow}>
                        <View style={[s.tag, { backgroundColor: badge.bg }]}>
                            <Text style={[s.tagTxt, { color: badge.color, fontWeight: '700' }]}>{badge.label}</Text>
                        </View>
                        {item.subscription ? (
                            <View style={[s.tag, { backgroundColor: subColors.bg }]}>
                                <Text style={[s.tagTxt, { color: subColors.color, fontWeight: '600' }]}>{item.subscription}</Text>
                            </View>
                        ) : null}
                        {item.partner ? (
                            <View style={[s.tag, { backgroundColor: colors.primarySoft }]}>
                                <Ionicons name="business-outline" size={scaleSize(11)} color={colors.primary} />
                                <Text style={[s.tagTxt, { color: colors.primary }]} numberOfLines={1}>{item.partner.name}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>
                <Ionicons name="chevron-forward" size={scaleSize(16)} color={colors.textMuted} />
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Clients" showBackButton />

            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name="account-multiple" size={scaleSize(14)} color={colors.primary} />
                    <Text style={[s.statNum, { color: colors.primary }]}>{customers.length}</Text>
                    <Text style={s.statLabel}>Total clients</Text>
                </View>
                {filtered.length !== customers.length && (
                    <View style={[s.statChip, { backgroundColor: colors.warningSoft }]}>
                        <Ionicons name="search-outline" size={scaleSize(14)} color={colors.warning} />
                        <Text style={[s.statNum, { color: colors.warning }]}>{filtered.length}</Text>
                        <Text style={s.statLabel}>Résultats</Text>
                    </View>
                )}
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={[s.searchInput, { color: colors.text }]}
                    placeholder="Rechercher un client..."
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
                        <RefreshControl refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(); }}
                            colors={[colors.primary]} tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={() => (
                        <View style={s.empty}>
                            <View style={[s.emptyIcon, { backgroundColor: colors.primarySoft }]}>
                                <MaterialCommunityIcons name="account-off-outline" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucun client'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Ajoutez votre premier client'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(90) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            <FloatingActionButton visible={canManage} onPress={() => goToForm('create')} />

            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem ? () => goToForm('view', selectedItem) : null}
                onEdit={selectedItem && canManage ? () => goToForm('edit', selectedItem) : null}
                onDelete={selectedItem && canManage ? () => handleDeleteRequest(selectedItem) : null}
            />
            <ConfirmDeleteModal
                visible={deleteItem !== null}
                onCancel={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                itemName={deleteItem ? deleteItem.name : ''}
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

    item: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(14),
        padding: scaleSize(14), marginBottom: scaleSize(8),
        borderWidth: 1, borderColor: colors.border, elevation: 1,
    },
    avatar: { width: scaleSize(44), height: scaleSize(44), borderRadius: scaleSize(22), justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12) },
    avatarTxt: { fontWeight: '800', fontSize: scaleFont(18) },
    info: { flex: 1 },
    name: { fontSize: scaleFont(15), fontWeight: '600', color: colors.text, marginBottom: scaleSize(4) },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5), marginTop: scaleSize(3) },
    tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface2, borderRadius: scaleSize(6), paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(2), gap: scaleSize(3) },
    tagTxt: { fontSize: scaleFont(11), color: colors.textMuted },
    statusDot: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3) },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },
});

export default CustomerScreen;