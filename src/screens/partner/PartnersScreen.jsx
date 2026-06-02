import React, { useState, useCallback, useMemo } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, SafeAreaView,
    ActivityIndicator, TextInput, RefreshControl, Alert,
    StyleSheet, Image,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getPartners, deletePartner } from '../../services/partnerService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../theme/theme';
import Header from '../../components/Header';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';

const PartnersScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [partners,   setPartners]   = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [deleteItem, setDeleteItem] = useState(null);

    const canManage = hasPermission('partners');

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getPartners();
            setPartners(Array.isArray(data) ? data : []);
        } catch (e) {
            Alert.alert('Erreur', e.message || 'Impossible de charger les partenaires');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() =>
        partners.filter(p =>
            (p.name || '').toLowerCase().includes(searchText.toLowerCase())
        ), [partners, searchText]);

    const goToForm = (mode, partner) => {
        navigation.navigate('PartnerForm', { mode, partnerId: partner ? partner.id : null });
    };

    const handleDelete = async () => {
        try {
            await deletePartner(deleteItem.id);
            setDeleteItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message || 'Échec de la suppression');
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={s.card}
            onPress={() => goToForm('view', item)}
            activeOpacity={0.75}
        >
            <View style={s.cardRow}>
                {item.logo ? (
                    <Image source={{ uri: item.logo }} style={s.logo} />
                ) : (
                    <View style={[s.logoPlaceholder, { backgroundColor: colors.primary + '18' }]}>
                        <Text style={[s.logoLetter, { color: colors.primary }]}>
                            {(item.name || 'P').charAt(0).toUpperCase()}
                        </Text>
                    </View>
                )}
                <View style={{ flex: 1 }}>
                    <Text style={s.partnerName} numberOfLines={1}>{item.name}</Text>
                    <View style={s.contactRow}>
                        {item.phone ? (
                            <View style={s.contactChip}>
                                <Ionicons name="call-outline" size={scaleSize(11)} color={colors.textMuted} />
                                <Text style={s.contactText}>{item.phone}</Text>
                            </View>
                        ) : null}
                        {item.email ? (
                            <View style={s.contactChip}>
                                <Ionicons name="mail-outline" size={scaleSize(11)} color={colors.textMuted} />
                                <Text style={s.contactText} numberOfLines={1}>{item.email}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>
                <View style={[s.statusDot, { backgroundColor: item.status === 'active' ? colors.success : colors.textMuted }]} />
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
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header title="Partenaires" showBackButton />

            <View style={s.statsBar}>
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: colors.primary }]}>{partners.length}</Text>
                    <Text style={s.statLabel}>Partenaires</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: colors.success }]}>
                        {partners.filter(p => p.status === 'active').length}
                    </Text>
                    <Text style={s.statLabel}>Actifs</Text>
                </View>
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(18)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher par nom..."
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
                                <MaterialCommunityIcons name="handshake-off" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucun partenaire'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer un partenaire'}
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
                itemName={deleteItem ? deleteItem.name : ''}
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
        backgroundColor: colors.card, borderRadius: scaleSize(16),
        padding: scaleSize(14), marginBottom: scaleSize(10),
        borderWidth: 1, borderColor: colors.border,
        elevation: 2, shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 6,
    },
    cardRow:     { flexDirection: 'row', alignItems: 'center' },
    logo:        { width: scaleSize(44), height: scaleSize(44), borderRadius: scaleSize(12), marginRight: scaleSize(10) },
    logoPlaceholder: {
        width: scaleSize(44), height: scaleSize(44),
        borderRadius: scaleSize(12), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    logoLetter:  { fontSize: scaleFont(20), fontWeight: '800' },
    partnerName: { fontSize: scaleFont(15), fontWeight: '700', color: colors.text },
    contactRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(6), marginTop: scaleSize(4) },
    contactChip: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(3),
        backgroundColor: colors.surface2, borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(3),
    },
    contactText: { fontSize: scaleFont(11), color: colors.textMuted },
    statusDot: {
        width: scaleSize(10), height: scaleSize(10),
        borderRadius: scaleSize(5), marginLeft: scaleSize(8),
    },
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

export default PartnersScreen;
