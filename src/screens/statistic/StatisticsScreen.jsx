import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet, TouchableOpacity,
    ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getStatistics } from '../../services/statisticService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import Header from '../../components/Header';

const getSW = () => Dimensions.get('window').width;

const DATE_RANGES = [
    { key: 'today',      label: 'Aujourd\'hui' },
    { key: 'this_week',  label: 'Cette semaine' },
    { key: 'this_month', label: 'Ce mois' },
    { key: 'this_year',  label: 'Cette année' },
];

const STAT_CARDS = [
    { key: 'total_sales',    label: 'Ventes',      icon: 'cart-outline',             iconSet: 'Ionicons',             color: '#0095FF' },
    { key: 'total_purchases',label: 'Achats',       icon: 'truck-outline',            iconSet: 'Ionicons',             color: '#FF6B6B' },
    { key: 'total_charges',  label: 'Charges',      icon: 'receipt-outline',          iconSet: 'Ionicons',             color: '#FFB946' },
    { key: 'profits',        label: 'Profits',      icon: 'trending-up',              iconSet: 'MaterialCommunityIcons', color: '#00C48C' },
    { key: 'total_credit',   label: 'Crédits',      icon: 'arrow-up-circle-outline', iconSet: 'Ionicons',             color: '#6C63FF' },
    { key: 'total_debit',    label: 'Débits',       icon: 'arrow-down-circle-outline',iconSet: 'Ionicons',             color: '#FF7AC6' },
];

const StatisticsScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [stats, setStats] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [screenWidth, setScreenWidth] = useState(getSW());
    const [activeRange, setActiveRange] = useState('this_month');

    useEffect(() => {
        const sub = Dimensions.addEventListener('change', ({ window }) => setScreenWidth(window.width));
        return () => sub?.remove();
    }, []);

    const fetchData = useCallback(async (showLoader = true) => {
        if (!hasPermission('statistics')) {
            setLoading(false);
            setRefreshing(false);
            return;
        }
        try {
            if (showLoader) setLoading(true);
            const data = await getStatistics();
            const charges = Array.isArray(data.balancesByMonth?.charges)
                ? data.balancesByMonth.charges.reduce((a, b) => a + (parseFloat(b) || 0), 0)
                : 0;
            setStats({
                total_sales:     parseFloat(data.totalVentes) || 0,
                total_purchases: parseFloat(data.totalAchats) || 0,
                total_charges:   charges,
                profits:        (parseFloat(data.totalVentes) || 0) - (parseFloat(data.totalAchats) || 0),
                total_credit:   parseFloat(data.totalCredit) || 0,
                total_debit:    parseFloat(data.totalDebit) || 0,
            });
        } catch (e) {
            setStats({});
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [hasPermission]);

    useEffect(() => { fetchData(); }, []);
    useFocusEffect(useCallback(() => { fetchData(false); }, [fetchData]));

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const fmtInt = v => Number(v || 0).toLocaleString('fr-FR');

    const getIcon = (card) => {
        const props = { size: scaleSize(22), color: card.color };
        switch (card.iconSet) {
            case 'MaterialCommunityIcons':
                return <MaterialCommunityIcons name={card.icon} {...props} />;
            case 'MaterialIcons':
                return <MaterialIcons name={card.icon} {...props} />;
            default:
                return <Ionicons name={card.icon} {...props} />;
        }
    };

    const getVal = (card) => {
        const val = stats[card.key];
        const monetary = ['total_sales', 'total_purchases', 'total_charges', 'profits', 'total_credit', 'total_debit'];
        if (monetary.includes(card.key)) return fmt(val) + ' MAD';
        return fmtInt(val);
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet, screenWidth);

    if (!hasPermission('statistics')) return (
        <SafeAreaView style={s.container}>
            <Header title="Statistiques" showBackButton />
            <View style={s.errWrap}>
                <View style={[s.errIcon, { backgroundColor: colors.dangerSoft }]}>
                    <Ionicons name="lock-closed-outline" size={scaleSize(36)} color={colors.danger} />
                </View>
                <Text style={s.errTitle}>Accès restreint</Text>
                <Text style={s.errMsg}>Vous n'avez pas la permission de consulter les statistiques.</Text>
            </View>
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <Header title="Statistiques" showBackButton />

            {loading && !refreshing ? (
                <View style={s.loader}><ActivityIndicator size="large" color={colors.primary} /></View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(false); }}
                            colors={[colors.primary]}
                            tintColor={colors.primary}
                        />
                    }
                    contentContainerStyle={{ paddingBottom: scaleSize(40) }}
                >
                    {/* Summary bar */}
                    <View style={s.summaryBar}>
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.success }]}>
                                {fmt(stats.total_sales)}
                            </Text>
                            <Text style={s.summaryLabel}>Ventes</Text>
                        </View>
                        <View style={s.summaryDivider} />
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.danger }]}>
                                {fmt(stats.total_purchases)}
                            </Text>
                            <Text style={s.summaryLabel}>Achats</Text>
                        </View>
                        <View style={s.summaryDivider} />
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.warning }]}>
                                {fmt(stats.total_charges)}
                            </Text>
                            <Text style={s.summaryLabel}>Charges</Text>
                        </View>
                        <View style={s.summaryDivider} />
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.primary }]}>
                                {fmt(stats.profits)}
                            </Text>
                            <Text style={s.summaryLabel}>Profits</Text>
                        </View>
                    </View>

                    {/* Date range filter */}
                    <View style={s.filterRow}>
                        {DATE_RANGES.map(r => (
                            <TouchableOpacity
                                key={r.key}
                                style={[
                                    s.filterChip,
                                    activeRange === r.key && { backgroundColor: colors.primary, borderColor: colors.primary },
                                ]}
                                onPress={() => setActiveRange(r.key)}
                            >
                                <Text style={[
                                    s.filterChipTxt,
                                    activeRange === r.key && { color: '#fff' },
                                ]}>
                                    {r.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Statistics cards grid */}
                    <View style={s.section}>
                        <Text style={s.sectionTitle}>APERÇU</Text>
                        <View style={s.statsGrid}>
                            {STAT_CARDS.map(card => (
                                <View key={card.key} style={s.statCard}>
                                    <View style={[s.statAccent, { backgroundColor: card.color }]} />
                                    <View style={s.statBody}>
                                        <View style={s.statTopRow}>
                                            <View style={[s.statIconBubble, { backgroundColor: card.color + '18' }]}>
                                                {getIcon(card)}
                                            </View>
                                        </View>
                                        <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
                                            {getVal(card)}
                                        </Text>
                                        <View style={s.statBottomRow}>
                                            <Text style={s.statLabel} numberOfLines={1}>{card.label}</Text>
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet, SW) => {
    const PAD = scaleSize(isTablet ? 24 : 16);
    const GAP = scaleSize(10);
    const CARD_W = (SW - PAD * 2 - GAP) / 2;

    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        loader:    { flex: 1, justifyContent: 'center', alignItems: 'center' },

        summaryBar: {
            flexDirection: 'row', backgroundColor: colors.card,
            borderBottomWidth: 1, borderBottomColor: colors.border,
            paddingVertical: scaleSize(12),
        },
        summaryItem:  { flex: 1, alignItems: 'center' },
        summaryVal:   { fontSize: scaleFont(15), fontWeight: '800' },
        summaryLabel: { fontSize: scaleFont(10), color: colors.textMuted, marginTop: scaleSize(2) },
        summaryDivider: { width: 1, backgroundColor: colors.border, marginVertical: scaleSize(4) },

        filterRow: {
            flexDirection: 'row', paddingHorizontal: PAD,
            paddingVertical: scaleSize(12), gap: scaleSize(8),
        },
        filterChip: {
            borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border,
            paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(7),
            backgroundColor: colors.card,
        },
        filterChipTxt: { fontSize: scaleFont(12), color: colors.textMuted, fontWeight: '600' },

        section:      { paddingHorizontal: PAD, paddingTop: scaleSize(8) },
        sectionTitle: { fontSize: scaleFont(11), fontWeight: '700', color: colors.textMuted, letterSpacing: 1.2, marginBottom: scaleSize(10) },

        statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
        statCard: {
            width: CARD_W,
            flexDirection: 'row',
            backgroundColor: colors.card,
            borderRadius: scaleSize(14),
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06,
            shadowRadius: 6,
        },
        statAccent: { width: scaleSize(4) },
        statBody: {
            flex: 1,
            paddingHorizontal: scaleSize(12),
            paddingVertical: scaleSize(12),
            gap: scaleSize(8),
        },
        statTopRow: { flexDirection: 'row', alignItems: 'center' },
        statIconBubble: {
            width: scaleSize(38), height: scaleSize(38),
            borderRadius: scaleSize(10),
            justifyContent: 'center', alignItems: 'center',
        },
        statValue: {
            fontSize: scaleFont(16),
            fontWeight: '800',
            color: colors.text,
            lineHeight: scaleFont(20),
        },
        statBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        statLabel: {
            fontSize: scaleFont(12),
            color: colors.textMuted,
            fontWeight: '600',
            flexShrink: 1,
        },

        errWrap:   { flex: 1, justifyContent: 'center', alignItems: 'center', padding: scaleSize(32) },
        errIcon:   { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16) },
        errTitle:  { fontSize: scaleFont(18), fontWeight: '700', color: colors.text, marginBottom: scaleSize(8) },
        errMsg:    { fontSize: scaleFont(14), color: colors.textMuted, textAlign: 'center', marginBottom: scaleSize(22), lineHeight: scaleSize(22) },
    });
};

export default StatisticsScreen;
