import React, { useState, useCallback, useRef } from 'react';
import {
    View, Text, FlatList, StyleSheet, SafeAreaView,
    ActivityIndicator, TextInput, RefreshControl,
    TouchableOpacity, Alert, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import { getUsers, deleteUser } from '../../services/userService';
import { ROLES } from '../../constants';
import { useAppTheme } from '../../theme/theme';

const ROLE_CONFIG = {
    [ROLES.SYSADMIN]: { label: 'SysAdmin', color: '#7C3AED' },
    [ROLES.SUPERADMIN]: { label: 'Super Admin', color: '#DC2626' },
    [ROLES.ADMIN]: { label: 'Admin', color: '#2563EB' },
    [ROLES.GERANT]: { label: 'Gérant', color: '#059669' },
    [ROLES.AGENT_SUPPORT]: { label: 'Support', color: '#D97706' },
};

const UserScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize } = useAppTheme();
    const [users, setUsers] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const scrollY = useRef(new Animated.Value(0)).current;

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getUsers(navigation);
            const list = data || [];
            setUsers(list);
            setFiltered(list);
        } catch (error) {
            Alert.alert('Erreur', error.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const handleSearch = (text) => {
        setSearchText(text);
        if (!text.trim()) { setFiltered(users); return; }
        const q = text.toLowerCase();
        setFiltered(users.filter(u =>
            (u.name || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q)
        ));
    };

    const handleDelete = (item) => {
        Alert.alert('Supprimer', `Supprimer l'utilisateur "${item.name}" ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer', style: 'destructive',
                onPress: async () => {
                    try { await deleteUser(item.id, navigation); fetchData(); }
                    catch (e) { Alert.alert('Erreur', e.message); }
                }
            }
        ]);
    };

    const styles = makeStyles(colors, scaleSize);

    const renderItem = ({ item }) => {
        const roles = Array.isArray(item.roles) ? item.roles : [item.roles];
        const primaryRole = roles[0];
        const roleConfig = ROLE_CONFIG[primaryRole] || { label: primaryRole || 'Utilisateur', color: colors.textMuted };

        return (
            <View style={styles.item}>
                <View style={[styles.avatar, { backgroundColor: roleConfig.color + '20' }]}>
                    <Text style={[styles.avatarText, { color: roleConfig.color }]}>
                        {(item.name || 'U').charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.email} numberOfLines={1}>{item.email}</Text>
                    <View style={[styles.roleBadge, { backgroundColor: roleConfig.color + '15' }]}>
                        <Text style={[styles.roleText, { color: roleConfig.color }]}>{roleConfig.label}</Text>
                    </View>
                </View>
                <View style={styles.actions}>
                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primaryLight + '20' }]}
                        onPress={() => navigation.navigate('UserForm', { user: item })}>
                        <Ionicons name="pencil-outline" size={scaleSize(16)} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.danger + '20' }]}
                        onPress={() => handleDelete(item)}>
                        <Ionicons name="trash-outline" size={scaleSize(16)} color={colors.danger} />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <Header title="Utilisateurs" />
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
                <View style={styles.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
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

            <TouchableOpacity style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('UserForm', { user: null })}>
                <Ionicons name="add" size={scaleSize(28)} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: scaleSize(10), marginHorizontal: scaleSize(16), marginVertical: scaleSize(12), paddingHorizontal: scaleSize(15), paddingVertical: scaleSize(10), elevation: 2, shadowColor: colors.text, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
    searchInput: { flex: 1, fontSize: scaleSize(16), color: colors.text },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(80) },
    item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: scaleSize(12), padding: scaleSize(14), marginBottom: scaleSize(10), borderWidth: 1, borderColor: colors.border, elevation: 1, shadowColor: colors.text, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
    avatar: { width: scaleSize(46), height: scaleSize(46), borderRadius: scaleSize(23), justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12) },
    avatarText: { fontWeight: 'bold', fontSize: scaleSize(20) },
    info: { flex: 1 },
    name: { fontSize: scaleSize(16), fontWeight: '600', color: colors.text },
    email: { fontSize: scaleSize(13), color: colors.textSecondary, marginTop: scaleSize(2) },
    roleBadge: { alignSelf: 'flex-start', borderRadius: scaleSize(6), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(2), marginTop: scaleSize(4) },
    roleText: { fontSize: scaleSize(11), fontWeight: '600' },
    actions: { flexDirection: 'row', gap: scaleSize(8) },
    actionBtn: { width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(8), justifyContent: 'center', alignItems: 'center' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyText: { fontSize: scaleSize(16), color: colors.textMuted, marginTop: scaleSize(12) },
    fab: { position: 'absolute', bottom: scaleSize(24), right: scaleSize(20), width: scaleSize(56), height: scaleSize(56), borderRadius: scaleSize(28), justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6 },
});

export default UserScreen;