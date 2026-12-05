import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import { getUsers, deleteUser } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';
import PartnerBadge from '../../components/PartnerBadge';

const ROLE_COLORS = [
    '#7C3AED', '#DC2626', '#2563EB', '#059669',
    '#D97706', '#0891B2', '#DB2777', '#65A30D',
];

const roleColor = (name) => {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return ROLE_COLORS[Math.abs(hash) % ROLE_COLORS.length];
};

const UserScreen = () => {
    const navigation = useNavigation();
    const { colors } = useAppTheme();
    const { hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('users.create') || hasPermission('all');
    const canView = hasPermission('users.show') || hasPermission('all');
    const canEdit = hasPermission('users.edit') || hasPermission('all');
    const canDelete = hasPermission('users.destroy') || hasPermission('all');
    const canViewAll = hasPermission('all');

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [deleteItem, setDeleteItem] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const scrollY = useRef(new Animated.Value(0)).current;

    // Dans fetchData
    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const result = await getUsers(navigation);
            const list = result?.users || [];
            setUsers(list);
            // Stocker les rôles accessibles si besoin
        } catch (error) {
            Alert.alert('Erreur', error.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return q ? users.filter(u =>
            (u.name || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q)
        ) : users;
    }, [users, searchText]);
    const handleSearch = setSearchText;

    const openOptions = (item) => {
        // 🔥 Ne permettre l'ouverture que si l'utilisateur a la permission de voir
        if (canView) {
            setSelectedItem(item);
            setOptionsVisible(true);
        }
    };

    const handleView = (item) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('UserForm', { user: item, mode: 'view' });
    };

    const handleEdit = (item) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('UserForm', { user: item, mode: 'edit' });
    };

    const handleDeleteRequest = (item) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        setDeleteItem(item);
    };

    const handleDelete = async () => {
        try {
            await deleteUser(deleteItem.id, navigation);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const styles = makeStyles(colors, scaleSize);

    const renderItem = ({ item }) => {
        const roles = (Array.isArray(item.roles) ? item.roles : [item.roles])
            .filter(Boolean)
            .map(role => typeof role === 'object' ? role.name || 'Utilisateur' : role);
        const primaryRole = roles[0] || 'Utilisateur';
        const color = roleColor(primaryRole);
        const isActive = item.active !== undefined ? item.active : true;

        return (
            <TouchableOpacity
                style={styles.item}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                <View style={[styles.avatar, { backgroundColor: color + '20' }]}>
                    <Text style={[styles.avatarText, { color }]}>
                        {(item.name || 'U').charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.info}>
                    <View style={styles.nameRow}>
                        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                    </View>
                    {canViewAll && item.partner?.name ? <PartnerBadge name={item.partner.name} /> : null}
                    <View style={styles.metaRow}>
                        <Text style={styles.email} numberOfLines={1}>{item.email}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: (isActive ? colors.success : colors.danger) + '14' }]}>
                            <Text style={[styles.statusText, { color: isActive ? colors.success : colors.danger }]}>
                                {isActive ? 'Actif' : 'Inactif'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.rolesWrap}>
                        {roles.length > 0 ? roles.map(roleName => {
                            const badgeColor = roleColor(roleName);
                            return (
                                <View key={roleName} style={[styles.roleBadge, { backgroundColor: badgeColor + '15' }]}>
                                    <Text style={[styles.roleText, { color: badgeColor }]} numberOfLines={1}>{roleName}</Text>
                                </View>
                            );
                        }) : <></>}
                    </View>
                </View>

                <Ionicons name="chevron-forward" size={scaleSize(16)} color={colors.textMuted} />
            </TouchableOpacity>
        );
    };

    return (
        <ListScreenLayout title="Utilisateurs" style={styles.container}>
            <View style={styles.searchContainer}>
                <Ionicons name="search-outline" size={scaleSize(20)} color="gray" style={{ marginRight: scaleSize(10) }} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher un utilisateur..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={handleSearch}
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => handleSearch('')}>
                        <Ionicons name="close-circle-outline" size={scaleSize(20)} color="gray" />
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <ListSkeleton />
            ) : (
                <Animated.FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id?.toString()}
                    renderItem={renderItem}
                    onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[colors.primary]} />}
                    ListEmptyComponent={() => (
                        <View style={styles.empty}>
                            <Ionicons name="people-outline" size={scaleSize(48)} color={colors.textMuted} />
                            <Text style={styles.emptyText}>{searchText ? 'Aucun résultat' : 'Aucun utilisateur'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[styles.list, filtered.length === 0 && { flexGrow: 1 }]}
                />
            )}

            {/* 🔥 FAB visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => navigation.navigate('UserForm', { user: null, mode: 'create' })}
            />

            {/* 🔥 OptionsModal avec permissions */}
            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem && canView ? () => handleView(selectedItem) : null}
                onEdit={selectedItem && canEdit ? () => handleEdit(selectedItem) : null}
                onDelete={selectedItem && canDelete ? () => handleDeleteRequest(selectedItem) : null}
            />

            <ConfirmDeleteModal
                visible={deleteItem !== null}
                onCancel={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                itemName={deleteItem ? deleteItem.name : ''}
            />
        </ListScreenLayout>
    );
};

const makeStyles = (colors, scaleSize) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: scaleSize(10),
        marginHorizontal: scaleSize(16),
        marginVertical: scaleSize(12),
        paddingHorizontal: scaleSize(15),
        paddingVertical: scaleSize(10),
        elevation: 2,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3
    },
    searchInput: { flex: 1, fontSize: scaleSize(16), color: colors.text },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(80) },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        padding: scaleSize(14),
        marginBottom: scaleSize(10),
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 1,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2
    },
    avatar: {
        width: scaleSize(46),
        height: scaleSize(46),
        borderRadius: scaleSize(23),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scaleSize(12)
    },
    avatarText: { fontWeight: 'bold', fontSize: scaleSize(20) },
    info: { flex: 1 },
    name: { fontSize: scaleSize(16), fontWeight: '600', color: colors.text, flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6) },
    activeDot: { width: scaleSize(8), height: scaleSize(8), borderRadius: scaleSize(4) },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8), marginTop: scaleSize(2) },
    email: { flex: 1, fontSize: scaleSize(13), color: colors.textSecondary },
    rolesSection: {
        marginTop: scaleSize(8),
        paddingTop: scaleSize(8),
        borderTopWidth: 1,
        borderTopColor: colors.border
    },
    rolesLabel: {
        fontSize: scaleSize(10),
        fontWeight: '700',
        color: colors.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 0.3,
        marginBottom: scaleSize(5)
    },
    rolesWrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: scaleSize(6) },
    roleBadge: { borderRadius: scaleSize(6), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(3), maxWidth: '100%' },
    roleText: { fontSize: scaleSize(11), fontWeight: '600' },
    statusBadge: { borderRadius: scaleSize(999), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(3) },
    statusText: { fontSize: scaleSize(11), fontWeight: '700' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyText: { fontSize: scaleSize(16), color: colors.textMuted, marginTop: scaleSize(12) },
});

export default UserScreen;
