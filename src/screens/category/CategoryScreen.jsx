import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import { getCategories, deleteCategory } from '../../services/categorieService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';
import { BASE_URL } from '../../constants';

const CategoryScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { user: currentUser, hasPermission } = useAuth();

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('categories.create') || hasPermission('all');
    const canView = hasPermission('categories.show') || hasPermission('all');
    const canEdit = hasPermission('categories.edit') || hasPermission('all');
    const canDelete = hasPermission('categories.destroy') || hasPermission('all');

    const [categories, setCategories] = useState([]);
    const [filtered, setFiltered] = useState([]);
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
            const [catData] = await Promise.all([
                getCategories(navigation),
            ]);
            const sorted = (catData || []).sort((a, b) => a.name.localeCompare(b.name));
            setCategories(sorted);
            setFiltered(sorted);
        } catch (e) { Alert.alert('Erreur', e.message); }
        finally { setLoading(false); setRefreshing(false); }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const handleSearch = (text) => {
        setSearchText(text);
        if (!text.trim()) { setFiltered(categories); return; }
        const q = text.toLowerCase();
        setFiltered(categories.filter(c => (c.name || '').toLowerCase().includes(q)));
    };

    const navigateToForm = (mode, category = null) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('CategoryForm', { mode, categoryId: category?.id });
    };

    const navigateToSubCategories = (category) => {
        setOptionsVisible(false);
        navigation.navigate('SubCategoryScreen', {
            categoryId: category.id, categoryName: category.name,
        });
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
            await deleteCategory(deleteItem.id, navigation);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const initials = (item.name || 'C').charAt(0).toUpperCase();

        return (
            <TouchableOpacity
                style={s.item}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                {/* Avatar */}
                <View style={[s.avatar, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[s.avatarTxt, { color: colors.primary }]}>{initials}</Text>
                </View>

                {/* Info */}
                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                    <View style={s.tagRow}>
                        <View style={[
                            s.tag,
                            { backgroundColor: item.active ? colors.successSoft ?? '#e6f9f0' : colors.dangerSoft },
                        ]}>
                            <View style={[
                                s.statusDot,
                                { backgroundColor: item.active ? colors.success : colors.danger },
                            ]} />
                            <Text style={[s.tagTxt, { color: item.active ? colors.success : colors.danger }]}>
                                {item.active ? 'Actif' : 'Inactif'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Chevron */}
                <Ionicons name="chevron-forward" size={scaleSize(16)} color={colors.textMuted} />
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Catégories" showBackButton />

            {/* ── Stats bar ── */}
            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name="shape-outline" size={scaleSize(14)} color={colors.primary} />
                    <Text style={[s.statNum, { color: colors.primary }]}>{categories.length}</Text>
                    <Text style={s.statLabel}>Total catégories</Text>
                </View>
                {filtered.length !== categories.length && (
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
                    placeholder="Rechercher une catégorie..."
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
                                <MaterialCommunityIcons name="shape-outline" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucune catégorie'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Ajoutez votre première catégorie'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(90) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {/* ── FAB ── 🔥 Visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => navigateToForm('create')}
            />

            {/* ── OptionsModal ── 🔥 Avec permissions */}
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
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5) },
    tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface2, borderRadius: scaleSize(6), paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(2), gap: scaleSize(3) },
    tagTxt: { fontSize: scaleFont(11), color: colors.textMuted },
    statusDot: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3) },

    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },

});

export default CategoryScreen;