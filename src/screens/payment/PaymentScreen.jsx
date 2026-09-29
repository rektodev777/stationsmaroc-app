import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl, Alert, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getPayments, deletePayment } from '../../services/paymentService';
import { useAuth } from '../../context/AuthContext';
import { PAYMENT_MODES } from '../../constants';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';
import OptionsModal from '../../components/OptionsModal';
import FloatingActionButton from '../../components/FloatingActionButton';
import ListSkeleton from '../../components/ListSkeleton';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';

const supplierNameFromPayment = (payment) => payment?.supplier?.name || 'ce paiement';

const PAYMENT_MODE_ICONS = {
    espece: { icon: 'cash-outline', color: '#059669' },
    cheque: { icon: 'document-text-outline', color: '#D97706' },
    virement: { icon: 'swap-horizontal-outline', color: '#1A56DB' },
};

const PaymentScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [deleteVisible, setDeleteVisible] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);

    // 🔥 Permissions spécifiques
    const canCreate = hasPermission('purchase-payments.store') || hasPermission('all');
    const canView = hasPermission('purchase-payments.show') || hasPermission('all');
    const canEdit = hasPermission('purchase-payments.edit') || hasPermission('purchase-payments.update') || hasPermission('all');
    const canDelete = hasPermission('purchase-payments.destroy') || hasPermission('all');

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getPayments(navigation);
            const sorted = (data || []).sort((a, b) => new Date(b.payment_date || b.date) - new Date(a.payment_date || a.date));
            setPayments(sorted);
        } catch (e) {
            Alert.alert('Erreur', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const filtered = useMemo(() =>
        payments.filter(p => {
            const supplierName = (p.supplier && p.supplier.name) || '';
            const amount = parseFloat(p.amount || 0).toFixed(2);
            return supplierName.toLowerCase().includes(searchText.toLowerCase()) ||
                amount.includes(searchText.toLowerCase());
        }), [payments, searchText]);

    const totalAmount = useMemo(() =>
        payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0), [payments]);

    const goToForm = (mode, payment) => {
        setOptionsVisible(false);
        setSelectedItem(null);
        navigation.navigate('PaymentForm', { mode, paymentId: payment ? payment.id : null });
    };

    const openOptions = (item) => {
        setSelectedItem(item);
        setOptionsVisible(true);
    };

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const formatDate = (d) => {
        const date = new Date(d);
        return date.getDate().toString().padStart(2, '0') + '/' +
            (date.getMonth() + 1).toString().padStart(2, '0') + '/' +
            date.getFullYear();
    };

    const getPaymentMode = (value) => PAYMENT_MODES.find(m => m.value === value) || { value, label: value };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const supplierName = (item.supplier && item.supplier.name) || 'Fournisseur inconnu';
        const modeConfig = PAYMENT_MODE_ICONS[item.payment_mode] || { icon: 'cash-outline', color: colors.textMuted };
        const modeLabel = getPaymentMode(item.payment_mode);
        const isPaid = item.purchase?.status === 'paid';

        return (
            <TouchableOpacity
                style={s.card}
                onPress={() => canView && openOptions(item)}
                activeOpacity={0.75}
                disabled={!canView}
            >
                <View style={[s.cardAccent, { backgroundColor: modeConfig.color }]} />

                <View style={s.cardBody}>
                    <View style={s.cardRow}>
                        <View style={[s.supplierAvatar, { backgroundColor: colors.primary + '18' }]}>
                            <Text style={[s.supplierLetter, { color: colors.primary }]}>
                                {supplierName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <Text style={s.supplierName} numberOfLines={1}>{supplierName}</Text>
                        <Text style={[s.amount, { color: colors.primary }]}>
                            {fmt(item.amount)} MAD
                        </Text>
                    </View>

                    <View style={[s.cardRow, { marginTop: scaleSize(4), flexWrap: 'wrap', gap: scaleSize(4) }]}>
                        <View style={s.metaChip}>
                            <Ionicons name="calendar-outline" size={scaleSize(10)} color={colors.textMuted} />
                            <Text style={s.metaText}>{formatDate(item.payment_date || item.date)}</Text>
                        </View>
                        <View style={s.metaChip}>
                            <Ionicons name={modeConfig.icon} size={scaleSize(10)} color={modeConfig.color} />
                            <Text style={[s.metaText, { color: modeConfig.color }]}>{modeLabel.label}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Paiements" showBackButton />

            <View style={s.statsBar}>
                {[
                    { label: 'Total', val: payments.length, color: colors.primary },
                    { label: 'Montant total', val: fmt(totalAmount) + ' MAD', color: '#059669' },
                ].map(st => (
                    <View key={st.label} style={s.statItem}>
                        <Text style={[s.statNum, { color: st.color }]}>{st.val}</Text>
                        <Text style={s.statLabel}>{st.label}</Text>
                    </View>
                ))}
            </View>

            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(6) }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Rechercher..."
                    placeholderTextColor={colors.textMuted}
                    value={searchText}
                    onChangeText={setSearchText}
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText('')}>
                        <Ionicons name="close-circle" size={scaleSize(16)} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {loading ? (
                <ListSkeleton />
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={item => item.id.toString()}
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
                                <MaterialCommunityIcons name="credit-card-off" size={scaleSize(32)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>
                                {searchText ? 'Aucun résultat' : 'Aucun paiement'}
                            </Text>
                            <Text style={s.emptySub}>
                                {searchText ? 'Essayez un autre terme' : 'Commencez par créer un paiement'}
                            </Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(8), paddingBottom: scaleSize(80) },
                        filtered.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}

            {/* 🔥 FAB visible uniquement si l'utilisateur a la permission create */}
            <FloatingActionButton
                visible={canCreate}
                onPress={() => goToForm('create', null)}
            />

            {/* 🔥 OptionsModal avec onView uniquement si l'utilisateur a la permission show */}
            <OptionsModal
                visible={optionsVisible}
                onClose={() => { setOptionsVisible(false); setSelectedItem(null); }}
                onView={selectedItem && canView ? () => goToForm('view', selectedItem) : null}
                // 🔥 Suppression des options Edit et Delete
                onEdit={null}
                onDelete={null}
            />
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    // Stats compactes
    statsBar: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingVertical: scaleSize(8),
    },
    statItem: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: scaleFont(16), fontWeight: '800' },
    statLabel: { fontSize: scaleFont(10), color: colors.textMuted, marginTop: scaleSize(1) },

    // Search compact
    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(10),
        marginHorizontal: scaleSize(14), marginVertical: scaleSize(8),
        paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(8),
        borderWidth: 1, borderColor: colors.border,
    },
    searchInput: { flex: 1, fontSize: scaleFont(13), color: colors.text, paddingVertical: scaleSize(4) },

    // Card compacte
    card: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        marginBottom: scaleSize(6),
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },
    cardAccent: { width: scaleSize(3) },
    cardBody: { flex: 1, padding: scaleSize(10) },
    cardRow: { flexDirection: 'row', alignItems: 'center' },

    // Avatar plus petit
    supplierAvatar: {
        width: scaleSize(32),
        height: scaleSize(32),
        borderRadius: scaleSize(8),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scaleSize(8),
    },
    supplierLetter: { fontSize: scaleFont(14), fontWeight: '800' },
    supplierName: {
        flex: 1,
        fontSize: scaleFont(13),
        fontWeight: '600',
        color: colors.text,
        marginRight: scaleSize(6),
    },
    amount: {
        fontSize: scaleFont(14),
        fontWeight: '700',
    },

    // Badges plus compacts
    tag: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: scaleSize(4),
        paddingHorizontal: scaleSize(6),
        paddingVertical: scaleSize(2),
        gap: scaleSize(3),
    },
    tagText: { fontSize: scaleFont(9), fontWeight: '600' },
    metaChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(4),
        paddingHorizontal: scaleSize(6),
        paddingVertical: scaleSize(2),
        gap: scaleSize(3),
    },
    metaText: { fontSize: scaleFont(9), color: colors.textMuted },

    // Empty state
    empty: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: scaleSize(40),
    },
    emptyIcon: {
        width: scaleSize(60),
        height: scaleSize(60),
        borderRadius: scaleSize(30),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: scaleSize(12),
    },
    emptyTitle: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text },
    emptySub: { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(4) },
});

export default PaymentScreen;