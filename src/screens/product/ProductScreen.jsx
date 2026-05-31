import React, { useState, useCallback, useRef } from 'react';
import {
    View, Text, FlatList, StyleSheet, SafeAreaView,
    ActivityIndicator, TextInput, RefreshControl,
    TouchableOpacity, Alert, Animated,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import { getProducts, deleteProduct } from '../../services/productService';
import { useAppTheme } from '../../theme/theme';

const ProductScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize } = useAppTheme();
    const [products, setProducts] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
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

    const handleDelete = (item) => {
        Alert.alert('Supprimer', `Supprimer le produit "${item.name}" ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer', style: 'destructive',
                onPress: async () => {
                    try { await deleteProduct(item.id, navigation); fetchData(); }
                    catch (e) { Alert.alert('Erreur', e.message); }
                }
            }
        ]);
    };

    const formatCurrency = (v) => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const styles = makeStyles(colors, scaleSize);

    const renderItem = ({ item }) => (
        <View style={styles.item}>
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
            <View style={styles.actions}>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primaryLight + '20' }]}
                    onPress={() => navigation.navigate('ProductForm', { product: item })}>
                    <Ionicons name="pencil-outline" size={scaleSize(16)} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.danger + '20' }]}
                    onPress={() => handleDelete(item)}>
                    <Ionicons name="trash-outline" size={scaleSize(16)} color={colors.danger} />
                </TouchableOpacity>
            </View>
        </View>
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
                            <MaterialCommunityIcons name="package-variant-closed" size={scaleSize(48)} color={colors.textMuted} />
                            <Text style={styles.emptyText}>{searchText ? 'Aucun résultat' : 'Aucun produit'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[styles.list, filtered.length === 0 && { flexGrow: 1 }]}
                />
            )}

            <TouchableOpacity style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('ProductForm', { product: null })}>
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
    iconBox: { width: scaleSize(46), height: scaleSize(46), borderRadius: scaleSize(12), backgroundColor: colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12) },
    info: { flex: 1 },
    name: { fontSize: scaleSize(16), fontWeight: '600', color: colors.text },
    row: { flexDirection: 'row', alignItems: 'center', marginTop: scaleSize(4), gap: scaleSize(8) },
    badge: { backgroundColor: colors.primary + '20', borderRadius: scaleSize(6), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(2) },
    badgeText: { fontSize: scaleSize(11), color: colors.primary, fontWeight: '500' },
    price: { fontSize: scaleSize(14), fontWeight: '700' },
    actions: { flexDirection: 'row', gap: scaleSize(8) },
    actionBtn: { width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(8), justifyContent: 'center', alignItems: 'center' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
    emptyText: { fontSize: scaleSize(16), color: colors.textMuted, marginTop: scaleSize(12) },
    fab: { position: 'absolute', bottom: scaleSize(24), right: scaleSize(20), width: scaleSize(56), height: scaleSize(56), borderRadius: scaleSize(28), justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6 },
});

export default ProductScreen;