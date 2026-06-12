import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TextInput, RefreshControl, TouchableOpacity, Alert, Animated,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import { getProducts, deleteProduct } from '../../services/productService';
import { useAppTheme, scaleSize } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';

const ProductScreen = () => {
    const navigation = useNavigation();
    const { colors } = useAppTheme();
    const [products, setProducts] = useState([]);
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
            const data = await getProducts(navigation);
            const list = data || [];
            setProducts(list);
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
        if (!text.trim()) { setFiltered(products); return; }
        const q = text.toLowerCase();
        setFiltered(products.filter(p =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.category?.name || '').toLowerCase().includes(q)
        ));
    };

    const goToForm = (mode, product) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('ProductForm', { mode, product: product || null });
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
            await deleteProduct(deleteItem.id, navigation);
            setDeleteItem(null);
            setSelectedItem(null);
            fetchData();
        } catch (e) {
            Alert.alert('Erreur', e.message);
        }
    };

    const formatCurrency = (v) => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const styles = makeStyles(colors, scaleSize);

    const renderItem = ({ item }) => (
        <TouchableOpacity style={styles.item} onPress={() => openOptions(item)} activeOpacity={0.75}>
            <View style={styles.iconBox}>
                <MaterialCommunityIcons name="package-variant" size={scaleSize(24)} color={colors.primary} />
            </View>
            <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <View style={styles.row}>
                    {item.category?.name ? (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{item.category.name}</Text>
                        </View>
                    ) : null}
                    <Text style={[styles.price, { color: colors.primary }]}>
                        {formatCurrency(item.price)} MAD
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <Header title="Produits" />
            <View style={styles.searchContainer}>
                <Ionicons name="search-outline" size={scaleSize(20)} color="gray" style={{ marginRight: scaleSize(10) }} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher un produit..."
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
                            <MaterialCommunityIcons name="package-variant-closed" size={scaleSize(48)} color={colors.textMuted} />
                            <Text style={styles.emptyText}>{searchText ? 'Aucun résultat' : 'Aucun produit'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[styles.list, filtered.length === 0 && { flexGrow: 1 }]}
                />
            )}

            <FloatingActionButton visible={true} onPress={() => goToForm('create')} />

            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem ? () => goToForm('view', selectedItem) : null}
                onEdit={selectedItem ? () => goToForm('edit', selectedItem) : null}
                onDelete={selectedItem ? () => handleDeleteRequest(selectedItem) : null}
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

const makeStyles = (colors, scaleSize) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: scaleSize(10), marginHorizontal: scaleSize(16), marginVertical: scaleSize(12), paddingHorizontal: scaleSize(15), paddingVertical: scaleSize(10), elevation: 2, shadowColor: colors.text, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
    searchInput: { flex: 1, fontSize: scaleSize(16), color: colors.text },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(80) },
    item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: scaleSize(12), padding: scaleSize(14), marginBottom: scaleSize(10), borderWidth: 1, borderColor: colors.border, elevation: 1, shadowColor: colors.text, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
    iconBox: { width: scaleSize(46), height: scaleSize(46), borderRadius: scaleSize(12), backgroundColor: colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12) },
    info: { flex: 1 },
    name: { fontSize: scaleSize(16), fontWeight: '600', color: colors.text },
    row: { flexDirection: 'row', alignItems: 'center', marginTop: scaleSize(4), gap: scaleSize(8) },
    badge: { backgroundColor: colors.primary + '20', borderRadius: scaleSize(6), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(2) },
    badgeText: { fontSize: scaleSize(11), color: colors.primary, fontWeight: '500' },
    price: { fontSize: scaleSize(14), fontWeight: '700' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyText: { fontSize: scaleSize(16), color: colors.textMuted, marginTop: scaleSize(12) },
});

export default ProductScreen;