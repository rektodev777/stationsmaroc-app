import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TextInput, RefreshControl, Animated, TouchableOpacity, Alert, FlatList, Dimensions, ScrollView,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../../components/Header';
import { getBalance } from '../../services/balanceService';
import { TRANSACTION_NATURES } from '../../constants';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const { width: SW } = Dimensions.get('window');

const BalanceScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const scrollY = useRef(new Animated.Value(0)).current;

    const [balance, setBalance] = useState(null);
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [activeCard, setActiveCard] = useState(0); // 0=bancaire 1=espèces 2=total

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const groupByMonth = (list) => {
        const grouped = {};
        list.forEach(d => {
            const date = new Date(d.date);
            const key = date.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' }).toUpperCase();
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(d);
        });
        return Object.keys(grouped).map(k => ({ title: k, data: grouped[k] }));
    };

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getBalance(navigation);
            setBalance(data);
            const details = data?.details ? [...data.details] : [];
            details.sort((a, b) => new Date(b.date) - new Date(a.date));
            setSections(groupByMonth(details));
        } catch {
            Alert.alert('Erreur', 'Impossible de charger la balance.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const handleSearch = (text) => {
        setSearchText(text);
        const details = balance?.details ?? [];
        const list = !text.trim()
            ? [...details].sort((a, b) => new Date(b.date) - new Date(a.date))
            : details.filter(i =>
                (i.payment_mode || '').toLowerCase().includes(text.toLowerCase()) ||
                (i.transaction_nature || '').toLowerCase().includes(text.toLowerCase())
            );
        setSections(groupByMonth(list));
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);
    const total = (parseFloat(balance?.bank_balance) || 0) + (parseFloat(balance?.cash_balance) || 0);

    const CARDS = [
        { label: 'Bancaire', sub: 'Solde banque', val: balance?.bank_balance, icon: 'card-outline' },
        { label: 'Espèces', sub: 'Caisse', val: balance?.cash_balance, icon: 'cash-outline' },
        { label: 'Total', sub: 'Tous comptes', val: total, icon: 'wallet-outline' },
    ];

    const flatData = [];
    sections.forEach(sec => {
        flatData.push({ type: 'header', title: sec.title });
        sec.data.forEach(item => flatData.push({ type: 'item', ...item }));
    });

    const renderRow = ({ item }) => {
        if (item.type === 'header') {
            return (
                <View style={s.monthRow}>
                    <View style={s.monthLine} />
                    <Text style={s.monthText}>{item.title}</Text>
                    <View style={s.monthLine} />
                </View>
            );
        }

        const date = new Date(item.date);
        const day = date.getDate().toString().padStart(2, '0');
        const month = date.toLocaleDateString('fr-FR', { month: 'short' }).toUpperCase();
        const isDebit = item.transaction_type === 'debit';
        const nature = TRANSACTION_NATURES.find(n => n.value === item.transaction_nature);

        return (
            <View style={s.txRow}>
                <View style={[s.dateBadge, { backgroundColor: isDebit ? colors.dangerSoft : colors.successSoft }]}>
                    <Text style={[s.dateDay, { color: isDebit ? colors.danger : colors.success }]}>{day}</Text>
                    <Text style={[s.dateMon, { color: isDebit ? colors.danger : colors.success }]}>{month}</Text>
                </View>

                <View style={s.txInfo}>
                    <Text style={s.txMode} numberOfLines={1}>
                        {item.payment_mode
                            ? item.payment_mode.charAt(0).toUpperCase() + item.payment_mode.slice(1)
                            : '—'}
                    </Text>
                    <View style={[s.naturePill, { backgroundColor: isDebit ? colors.dangerSoft : colors.successSoft }]}>
                        <Text style={[s.natureText, { color: isDebit ? colors.danger : colors.success }]}>
                            {nature ? nature.label : item.transaction_nature}
                        </Text>
                    </View>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[s.txAmt, { color: isDebit ? colors.danger : colors.success }]}>
                        {isDebit ? '−' : '+'}{fmt(item.amount)}
                    </Text>
                    <Text style={s.txCur}>MAD</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Balance" showBackButton />

            {/* ── Bank-style cards (horizontal pager) ── */}
            <View style={s.cardsSection}>
                <ScrollView
                    horizontal
                    pagingEnabled={false}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.cardsScroll}
                    decelerationRate="fast"
                    snapToInterval={isTablet ? scaleSize(230) + scaleSize(12) : SW * 0.76 + scaleSize(12)}
                    snapToAlignment="start"
                    scrollEventThrottle={16}
                    onScroll={(e) => {
                        const x = e.nativeEvent.contentOffset.x;
                        const itemW = isTablet ? scaleSize(230) + scaleSize(12) : SW * 0.76 + scaleSize(12);
                        const index = Math.round(x / itemW);
                        setActiveCard(index);
                    }}
                >
                    {CARDS.map((card, idx) => (
                        <TouchableOpacity
                            key={card.label}
                            style={[s.bankCard, activeCard === idx && s.bankCardActive]}
                            onPress={() => setActiveCard(idx)}
                            activeOpacity={0.92}
                        >
                            {/* Decorative circles */}
                            <View style={s.cardDec1} />
                            <View style={s.cardDec2} />

                            {/* Top row: icon + currency badge */}
                            <View style={s.cardTop}>
                                <View style={s.cardIconWrap}>
                                    <Ionicons name={card.icon} size={scaleSize(20)} color="#fff" />
                                </View>
                                <View style={s.cardBadge}>
                                    <Text style={s.cardBadgeTxt}>MAD</Text>
                                </View>
                            </View>

                            {/* Sub label */}
                            <Text style={s.cardSub}>{card.sub}</Text>

                            {/* Amount */}
                            <Text style={s.cardAmt} numberOfLines={1} adjustsFontSizeToFit>
                                {fmt(card.val)}
                            </Text>

                            {/* Card name */}
                            <View style={s.cardBottom}>
                                <Text style={s.cardName}>{card.label}</Text>
                                <View style={s.cardDots}>
                                    {CARDS.map((_, i) => (
                                        <View key={i} style={[s.dot, activeCard === i && s.dotActive]} />
                                    ))}
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* ── Summary bar ── */}
            <View style={s.summaryBar}>
                {[
                    { label: 'Entrées', val: balance?.total_credit, icon: 'arrow-down-outline', color: colors.success },
                    { label: 'Sorties', val: balance?.total_debit, icon: 'arrow-up-outline', color: colors.danger },
                    { label: 'Transactions', val: balance?.details?.length || 0, icon: 'swap-horizontal-outline', color: colors.primary, isCount: true },
                ].map(st => (
                    <View key={st.label} style={s.summaryItem}>
                        <View style={[s.summaryIcon, { backgroundColor: st.color + '15' }]}>
                            <Ionicons name={st.icon} size={scaleSize(13)} color={st.color} />
                        </View>
                        <Text style={[s.summaryVal, { color: st.color }]}>
                            {st.isCount ? st.val : fmt(st.val)}
                        </Text>
                        <Text style={s.summaryLabel}>{st.label}</Text>
                    </View>
                ))}
            </View>

            {/* ── Search ── */}
            <View style={s.searchWrap}>
                <Ionicons name="search-outline" size={scaleSize(16)} color={colors.textMuted} style={{ marginRight: scaleSize(8) }} />
                <TextInput
                    style={[s.searchInput, { color: colors.text }]}
                    placeholder="Rechercher une transaction..."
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

            {/* ── Transactions list ── */}
            {loading ? (
                <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
            ) : (
                <Animated.FlatList
                    data={flatData}
                    keyExtractor={(item, idx) => item.id ? item.id.toString() : 'h-' + idx}
                    renderItem={renderRow}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: false }
                    )}
                    scrollEventThrottle={16}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(); }}
                            colors={[colors.primary]} tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={() => (
                        <View style={s.empty}>
                            <View style={[s.emptyIcon, { backgroundColor: colors.primarySoft }]}>
                                <MaterialCommunityIcons name="bank-off-outline" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? 'Aucun résultat' : 'Aucune transaction'}</Text>
                            <Text style={s.emptySub}>{searchText ? 'Essayez un autre terme' : 'Les transactions apparaîtront ici'}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(30) },
                        flatData.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => {
    const PAD = scaleSize(16);
    const BAL_W = isTablet ? scaleSize(220) : SW * 0.76;

    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },

        // Cards section
        cardsSection: { paddingVertical: scaleSize(16), backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
        cardsScroll: { paddingHorizontal: PAD, gap: scaleSize(12) },

        // Bank card
        bankCard: {
            width: BAL_W,
            backgroundColor: colors.primary,
            borderRadius: scaleSize(20),
            padding: scaleSize(20),
            overflow: 'hidden',
            elevation: 5,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.3,
            shadowRadius: 12,
            opacity: 0.88,
        },
        bankCardActive: { opacity: 1, elevation: 8 },

        // Decorative circles on card
        cardDec1: {
            position: 'absolute', width: scaleSize(140), height: scaleSize(140),
            borderRadius: scaleSize(70), backgroundColor: 'rgba(255,255,255,0.08)',
            top: -scaleSize(40), right: -scaleSize(40),
        },
        cardDec2: {
            position: 'absolute', width: scaleSize(90), height: scaleSize(90),
            borderRadius: scaleSize(45), backgroundColor: 'rgba(255,255,255,0.06)',
            bottom: -scaleSize(20), left: scaleSize(20),
        },

        cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(20) },
        cardIconWrap: { width: scaleSize(38), height: scaleSize(38), borderRadius: scaleSize(10), backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },
        cardBadge: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(4) },
        cardBadgeTxt: { fontSize: scaleFont(11), color: '#fff', fontWeight: '700', letterSpacing: 1 },

        cardSub: { fontSize: scaleFont(11), color: 'rgba(255,255,255,0.65)', marginBottom: scaleSize(4) },
        cardAmt: { fontSize: scaleFont(isTablet ? 28 : 26), fontWeight: '800', color: '#fff', letterSpacing: -0.5, marginBottom: scaleSize(16) },

        cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
        cardName: { fontSize: scaleFont(14), color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
        cardDots: { flexDirection: 'row', gap: scaleSize(5) },
        dot: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3), backgroundColor: 'rgba(255,255,255,0.35)' },
        dotActive: { backgroundColor: '#fff', width: scaleSize(16) },

        // Summary bar
        summaryBar: {
            flexDirection: 'row',
            backgroundColor: colors.card,
            borderBottomWidth: 1, borderBottomColor: colors.border,
            paddingVertical: scaleSize(12),
        },
        summaryItem: { flex: 1, alignItems: 'center', gap: scaleSize(4) },
        summaryIcon: { width: scaleSize(26), height: scaleSize(26), borderRadius: scaleSize(8), justifyContent: 'center', alignItems: 'center' },
        summaryVal: { fontSize: scaleFont(13), fontWeight: '700' },
        summaryLabel: { fontSize: scaleFont(10), color: colors.textMuted },

        // Search
        searchWrap: {
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.card, borderRadius: scaleSize(12),
            marginHorizontal: scaleSize(16), marginVertical: scaleSize(12),
            paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(10),
            borderWidth: 1, borderColor: colors.border, elevation: 1,
        },
        searchInput: { flex: 1, fontSize: scaleFont(14) },
        loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

        // Month separator
        monthRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: scaleSize(12), gap: scaleSize(8) },
        monthLine: { flex: 1, height: 1, backgroundColor: colors.border },
        monthText: { fontSize: scaleFont(10), fontWeight: '700', color: colors.textMuted, letterSpacing: 0.8 },

        // Transaction row
        txRow: {
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.card, borderRadius: scaleSize(14),
            padding: scaleSize(13), marginBottom: scaleSize(8),
            borderWidth: 1, borderColor: colors.border, elevation: 1,
        },
        dateBadge: {
            width: scaleSize(46), height: scaleSize(46), borderRadius: scaleSize(12),
            justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12),
        },
        dateDay: { fontSize: scaleFont(15), fontWeight: '800' },
        dateMon: { fontSize: scaleFont(9), fontWeight: '600' },
        txInfo: { flex: 1, gap: scaleSize(4) },
        txMode: { fontSize: scaleFont(14), fontWeight: '600', color: colors.text },
        naturePill: { alignSelf: 'flex-start', borderRadius: scaleSize(6), paddingHorizontal: scaleSize(7), paddingVertical: scaleSize(2) },
        natureText: { fontSize: scaleFont(11), fontWeight: '500' },
        txAmt: { fontSize: scaleFont(15), fontWeight: '800' },
        txCur: { fontSize: scaleFont(10), color: colors.textMuted },

        // Empty
        empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: scaleSize(60) },
        emptyIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
        emptyTitle: { fontSize: scaleFont(17), fontWeight: '700', color: colors.text },
        emptySub: { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(5) },
    });
};

export default BalanceScreen;