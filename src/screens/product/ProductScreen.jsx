import React, { useState, useCallback, useDeferredValue, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, TextInput, RefreshControl, TouchableOpacity, Platform } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
import AuthenticatedImage from '../../components/AuthenticatedImage';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import AppMessageModal from '../../components/AppMessageModal';
import { getProducts, deleteProduct } from '../../services/productService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';
import { BASE_URL } from '../../constants';
import PartnerBadge from '../../components/PartnerBadge';

const formatCurrency = value => Number.parseFloat(value || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const ProductScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();
    const canViewAll = hasPermission('all');

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('products.create') || hasPermission('all');
    const canView = hasPermission('products.show') || hasPermission('all');
    const canEdit = hasPermission('products.edit') || hasPermission('all');
    const canDelete = hasPermission('products.destroy') || hasPermission('all');

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [deleteItem, setDeleteItem] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [messageModal, setMessageModal] = useState({ visible: false, title: '', message: '', type: 'error' });
    const hasLoadedRef = useRef(false);
    const deferredSearchText = useDeferredValue(searchText);

    const fetchData = useCallback(async () => {
        try {
            if (!hasLoadedRef.current) setLoading(true);
            const prodData = await getProducts(navigation);
            const sorted = [...(prodData || [])].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            setProducts(sorted);
            hasLoadedRef.current = true;
        } catch (e) {
            setMessageModal({ visible: true, title: 'Chargement impossible', message: e.message || 'Impossible de charger les produits.', type: 'error' });
        }
        finally { setLoading(false); setRefreshing(false); }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() => {
        const term = deferredSearchText.trim().toLocaleLowerCase('fr');
        if (!term) return products;
        return products.filter(product =>
            (product.name || '').toLocaleLowerCase('fr').includes(term) ||
            (product.sub_category?.name || '').toLocaleLowerCase('fr').includes(term)
        );
    }, [deferredSearchText, products]);

    const navigateToForm = (mode, product = null) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('ProductForm', { mode, product: product || null });
    };

    const openOptions = useCallback((item) => {
        // 🔥 Ne permettre l'ouverture que si l'utilisateur a la permission de voir
        if (canView) {
            setSelectedItem(item);
            setOptionsVisible(true);
        }
    }, [canView]);

    const handleDeleteRequest = (item) => {
        setOptionsVisible(false);
        setDeleteItem(item);
    };

    const handleDelete = async () => {
        try {
            await deleteProduct(deleteItem.id, navigation);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            setMessageModal({ visible: true, title: 'Suppression impossible', message: e.message || 'Impossible de supprimer ce produit.', type: 'error' });
        }
    };

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData();
    }, [fetchData]);

    const s = useMemo(() => makeStyles(colors, scaleSize, scaleFont, isTablet), [colors, isTablet]);

    const renderItem = useCallback(({ item }) => {
        const initials = (item.name || 'P').charAt(0).toUpperCase();

        return (
            <TouchableOpacity
                style={s.item}
                onPress={() => openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                {/* Avatar / Image */}
                {item.image ? (
                    <AuthenticatedImage
                        source={{ uri: `${BASE_URL}${item.image.startsWith('/') ? '' : '/'}${item.image}` }}
                        style={s.avatarImage}
                    />
                ) : (
                    <View style={[s.avatar, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[s.avatarTxt, { color: colors.primary }]}>{initials}</Text>
                    </View>
                )}

                {/* Info */}
                <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                    <View style={s.tagRow}>
                        {/* Afficher uniquement le nom de la sous-catégorie */}
                        {item.sub_category?.name ? (
                            <View style={s.tag}>
                                <Ionicons name="pricetag-outline" size={scaleSize(11)} color={colors.textMuted} />
                                <Text style={s.tagTxt}>{item.sub_category.name}</Text>
                            </View>
                        ) : null}
                        {canViewAll && item.partner?.name ? <PartnerBadge name={item.partner.name} /> : null}

                        <Text style={[s.price, { color: colors.textMuted }]}>
                            {formatCurrency(item.sale_price || item.price)} MAD
                        </Text>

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
    }, [canView, canViewAll, colors, openOptions, s]);

    return (
        <ListScreenLayout title="Produits" style={s.container}>

            {/* ── Stats bar ── */}
            <View style={s.statsBar}>
                <View style={[s.statChip, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name="package-variant-closed" size={scaleSize(14)} color={colors.primary} />
                    <Text style={[s.statNum, { color: colors.primary }]}>{products.length}</Text>
                    <Text style={s.statLabel}>Total produits</Text>
                </View>
                {filtered.length !== products.length && (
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
                    onChangeText={setSearchText}
                    autoCorrect={false}
                    returnKeyType="search"
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText('')} accessibilityLabel="Effacer la recherche">
                        <Ionicons name="close-circle" size={scaleSize(17)} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {/* ── List ── */}
            {loading ? (
                <ListSkeleton />
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderItem}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={[colors.primary]}
                            tintColor={colors.primary}
                        />
                    }
                    initialNumToRender={12}
                    maxToRenderPerBatch={10}
                    updateCellsBatchingPeriod={40}
                    windowSize={7}
                    removeClippedSubviews={Platform.OS === 'android'}
                    keyboardDismissMode="on-drag"
                    keyboardShouldPersistTaps="handled"
                    ListEmptyComponent={() => (
                        <View style={s.empty}>
                            <View style={[s.emptyIcon, { backgroundColor: colors.primarySoft }]}>
                                <MaterialCommunityIcons name="package-variant-closed" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucun produit'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Ajoutez votre premier produit'}</Text>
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

            <AppMessageModal
                visible={messageModal.visible}
                title={messageModal.title}
                message={messageModal.message}
                type={messageModal.type}
                onClose={() => setMessageModal(prev => ({ ...prev, visible: false }))}
            />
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
    avatarImage: { width: scaleSize(44), height: scaleSize(44), borderRadius: scaleSize(22), marginRight: scaleSize(12) },
    avatarTxt: { fontWeight: '800', fontSize: scaleFont(18) },
    info: { flex: 1 },
    name: { fontSize: scaleFont(15), fontWeight: '600', color: colors.text, marginBottom: scaleSize(4) },
    price: { fontSize: scaleFont(11), marginTop: scaleSize(1) },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleSize(5) },
    tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface2, borderRadius: scaleSize(6), paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(2), gap: scaleSize(3) },
    tagTxt: { fontSize: scaleFont(11), color: colors.textMuted },
    statusDot: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3) },

    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },

});

export default ProductScreen;
