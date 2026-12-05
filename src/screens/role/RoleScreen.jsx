import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, TextInput, RefreshControl, TouchableOpacity, Alert, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import { getRoles, deleteRole } from '../../services/roleService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';
import PartnerBadge from '../../components/PartnerBadge';

const ROLE_COLORS = ['#7C3AED', '#DC2626', '#2563EB', '#059669', '#D97706', '#0891B2', '#DB2777', '#65A30D'];

const roleColor = (name) => {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return ROLE_COLORS[Math.abs(hash) % ROLE_COLORS.length];
};

const RoleScreen = () => {
    const navigation = useNavigation();
    const { colors } = useAppTheme();
    const { hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('roles.create') || hasPermission('all');
    const canView = hasPermission('roles.show') || hasPermission('all');
    const canEdit = hasPermission('roles.edit') || hasPermission('all');
    const canDelete = hasPermission('roles.destroy') || hasPermission('all');
    const canViewAll = hasPermission('all');

    const [roles, setRoles] = useState([]);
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
            const data = await getRoles();
            const list = data || [];
            setRoles(list);
        } catch (error) {
            Alert.alert('Erreur', error.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return q ? roles.filter(r => (r.name || '').toLowerCase().includes(q)) : roles;
    }, [roles, searchText]);
    const handleSearch = setSearchText;

    const navigateToForm = (mode, role = null) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('RoleForm', { mode, id: role?.id, roleData: role });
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
            await deleteRole(deleteItem.id);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const styles = makeStyles(colors, scaleSize);

    const renderItem = ({ item }) => {
        const color = roleColor(item.name);
        const initials = (item.name || 'R').charAt(0).toUpperCase();
        const perms = item.permissions || [];
        return (
            <TouchableOpacity
                style={styles.item}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                <View style={[styles.avatar, { backgroundColor: color + '20' }]}>
                    <Text style={[styles.avatarText, { color }]}>{initials}</Text>
                </View>
                <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                    {canViewAll && item.partner?.name ? <PartnerBadge name={item.partner.name} /> : null}
                    {item.description ? (
                        <Text style={styles.desc} numberOfLines={1}>{item.description}</Text>
                    ) : null}
                    <View style={styles.metaRow}>
                        <View style={[styles.metaChip, { backgroundColor: colors.primarySoft }]}>
                            <Ionicons name="shield-checkmark-outline" size={scaleSize(11)} color={colors.primary} />
                            <Text style={styles.metaText}>{item.permissions_count || 0} permissions</Text>
                        </View>
                        <View style={[styles.metaChip, { backgroundColor: colors.primarySoft }]}>
                            <Ionicons name="people-outline" size={scaleSize(11)} color={colors.primary} />
                            <Text style={styles.metaText}>{item.users_count || 0} utilisateurs</Text>
                        </View>
                    </View>
                </View>
                <Ionicons name="chevron-forward" size={scaleSize(16)} color={colors.textMuted} />
            </TouchableOpacity>
        );
    };

    return (
        <ListScreenLayout title="Rôles" style={styles.container}>

            <View style={styles.searchContainer}>
                <Ionicons name="search-outline" size={scaleSize(20)} color="gray" style={{ marginRight: scaleSize(10) }} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher un rôle..."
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
                    scrollEventThrottle={16}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[colors.primary]} />}
                    ListEmptyComponent={() => (
                        <View style={styles.empty}>
                            <Ionicons name="shield-outline" size={scaleSize(48)} color={colors.textMuted} />
                            <Text style={styles.emptyText}>{searchText ? 'Aucun résultat' : 'Aucun rôle'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[styles.list, filtered.length === 0 && { flexGrow: 1 }]}
                />
            )}

            {/* 🔥 FAB visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => navigateToForm('create')}
            />

            {/* 🔥 OptionsModal avec permissions */}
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
        elevation: 1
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
    name: { fontSize: scaleSize(16), fontWeight: '600', color: colors.text },
    desc: { fontSize: scaleSize(13), color: colors.textSecondary, marginTop: scaleSize(2) },
    metaRow: { flexDirection: 'row', gap: scaleSize(6), marginTop: scaleSize(6) },
    metaChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleSize(4),
        borderRadius: scaleSize(6),
        paddingHorizontal: scaleSize(7),
        paddingVertical: scaleSize(2)
    },
    metaText: { fontSize: scaleSize(11), color: colors.textMuted, fontWeight: '500' },
    permRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(4), marginTop: scaleSize(4) },
    permChip: { borderRadius: scaleSize(4), paddingHorizontal: scaleSize(6), paddingVertical: scaleSize(2) },
    permChipText: { fontSize: scaleSize(10), fontWeight: '500' },
    permMore: { fontSize: scaleSize(10), color: colors.textMuted, alignSelf: 'center' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyText: { fontSize: scaleSize(16), color: colors.textMuted, marginTop: scaleSize(12) },
});

export default RoleScreen;
