import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, RefreshControl, Animated, TouchableOpacity, Alert } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ListScreenLayout from '../../components/layout/ListScreenLayout';
import { getBalance } from '../../services/balanceService';
import { TRANSACTION_NATURES } from '../../constants';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import ListSkeleton from '../../components/ListSkeleton';
import BalanceCarousel from '../../components/BalanceCarousel';
import { useLanguage } from '../../context/LanguageContext';
import { formatNumber } from '../../i18n';
import { useTranslation } from 'react-i18next';

const BalanceScreen = () => {
    const navigation = useNavigation();
    const { colors, globalStyles } = useAppTheme();
    const { language } = useLanguage();
    const { t } = useTranslation();
    const scrollY = useRef(new Animated.Value(0)).current;

    const [balance, setBalance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const fmt = v => formatNumber(v, language);

    const groupByMonth = (list) => {
        const grouped = {};
        list.forEach(d => {
            const date = new Date(d.date);
            const key = date.toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', { year: 'numeric', month: 'long' }).toUpperCase();
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(d);
        });
        return Object.keys(grouped).map(k => ({ title: k, data: grouped[k] }));
    };

    const sections = useMemo(() => {
        const details = balance?.details ?? [];
        const q = searchText.trim().toLowerCase();
        const matching = q
            ? details.filter(item =>
                (item.payment_mode || '').toLowerCase().includes(q) ||
                (item.transaction_nature || '').toLowerCase().includes(q)
            )
            : [...details].sort((a, b) => new Date(b.date) - new Date(a.date));
        return groupByMonth(matching);
    }, [balance, searchText, language]);

    const fetchData = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) setLoading(true);
            const data = await getBalance(navigation);
            setBalance(data);
        } catch {
            Alert.alert(t('Erreur'), t('Impossible de charger la balance.'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(useCallback(() => { fetchData(true); }, [fetchData]));

    const handleSearch = (text) => {
        setSearchText(text);
    };

    const s = makeStyles(colors, scaleSize, scaleFont);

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
        const month = date.toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', { month: 'short' }).toUpperCase();
        const isDebit = item.transaction_type === 'debit';
        const nature = TRANSACTION_NATURES.find(n => n.value === item.transaction_nature);

        return (
            <View style={[globalStyles.listItem, s.txRow]}>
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
                            {t(nature ? nature.label : item.transaction_nature)}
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
        <ListScreenLayout title="Balance" style={s.container}>

            {/* ── Bank-style cards (horizontal pager) ── */}
            <View style={s.cardsSection}>
                <BalanceCarousel bankBalance={balance?.bank_balance} cashBalance={balance?.cash_balance} />
            </View>

            {/* ── Summary bar ── */}
            <View style={s.summaryBar}>
                {[
                    { label: t('Entrées'), val: balance?.total_credit, icon: 'arrow-down-outline', color: colors.success },
                    { label: t('Sorties'), val: balance?.total_debit, icon: 'arrow-up-outline', color: colors.danger },
                    { label: t('Transactions'), val: balance?.details?.length || 0, icon: 'swap-horizontal-outline', color: colors.primary, isCount: true },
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
                    placeholder={t('Rechercher une transaction...')}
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
                <ListSkeleton />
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
                            onRefresh={() => { setRefreshing(true); fetchData(false); }}
                            colors={[colors.primary]} tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={() => (
                        <View style={s.empty}>
                            <View style={[s.emptyIcon, { backgroundColor: colors.primarySoft }]}>
                                <MaterialCommunityIcons name="bank-off-outline" size={scaleSize(34)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>{searchText ? t('Aucun résultat') : t('Aucune transaction')}</Text>
                            <Text style={s.emptySub}>{searchText ? t('Essayez un autre terme') : t('Les transactions apparaîtront ici')}</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingBottom: scaleSize(30) },
                        flatData.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}
        </ListScreenLayout>
    );
};

const makeStyles = (colors, scaleSize, scaleFont) => {
    const PAD = scaleSize(16);

    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },

        // Shared dashboard balance cards
        cardsSection: { paddingVertical: scaleSize(16), paddingHorizontal: PAD, backgroundColor: colors.background },

        // Summary bar
        summaryBar: {
            flexDirection: 'row',
            backgroundColor: colors.card,
            borderBottomWidth: 1, borderBottomColor: colors.border,
            paddingVertical: scaleSize(12),
        },
        summaryItem: { flex: 1, alignItems: 'center', gap: scaleSize(4) },
        summaryIcon: { width: scaleSize(26), height: scaleSize(26), borderRadius: scaleSize(8), justifyContent: 'center', alignItems: 'center' },
        summaryVal: { fontSize: scaleFont(20), fontWeight: '800' },
        summaryLabel: { fontSize: scaleFont(11), color: colors.textMuted },

        // Search
        searchWrap: {
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.inputBg, borderRadius: scaleSize(12),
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
        txRow: { elevation: 1 },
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
