import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet, TouchableOpacity,
    ActivityIndicator, RefreshControl, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getStatistics } from '../../services/statisticService';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import { CHART_COLORS, MONTHS_FR } from '../../constants/statistics';
import Header from '../../components/Header';
import BarChartCard from '../../components/charts/BarChartCard';
import LineChartCard from '../../components/charts/LineChartCard';
import PieChartCard from '../../components/charts/PieChartCard';

const TABS = [
    { key: 'purchases', label: 'Achats', icon: 'truck-outline' },
    { key: 'sales',     label: 'Ventes', icon: 'cart-outline' },
    { key: 'credits',   label: 'Crédits', icon: 'wallet-outline' },
    { key: 'balances',  label: 'Balances', icon: 'wallet-outline' },
];

const PURCHASE_SUB_TABS = [
    { key: 'configurable',    label: 'Configurables' },
    { key: 'nonConfigurable', label: 'Non configurables' },
];

const StatisticsScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { width: screenWidth } = useWindowDimensions();
    const { hasPermission } = useAuth();

    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('purchases');
    const [activeSubTab, setActiveSubTab] = useState('configurable');

    const fetchData = useCallback(async (showLoader = true) => {
        if (!hasPermission('statistics')) {
            setLoading(false);
            setRefreshing(false);
            return;
        }
        try {
            if (showLoader) setLoading(true);
            const data = await getStatistics();
            setStats(data);
        } catch (e) {
            setStats(null);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [hasPermission]);

    useEffect(() => { fetchData(); }, []);
    useFocusEffect(useCallback(() => { fetchData(false); }, [fetchData]));

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const fmtInt = v => Number(v || 0).toLocaleString('fr-FR');

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet, screenWidth);

    const safeStats = stats || {};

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

    const r = v => Math.round((parseFloat(v) || 0) * 100) / 100;
    const n = v => parseFloat(v) || 0;

    const renderStatCard = (label, value, color, icon, isCurrency = true) => (
        <View style={s.miniCard}>
            <View style={[s.miniIconWrap, { backgroundColor: color + '18' }]}>
                <Ionicons name={icon} size={scaleSize(isTablet ? 22 : 18)} color={color} />
            </View>
            <View style={s.miniBody}>
                <Text style={[s.miniValue, { color, fontSize: scaleFont(isTablet ? 16 : 14) }]} numberOfLines={1} adjustsFontSizeToFit>
                    {isCurrency ? fmt(value) + ' MAD' : fmtInt(value)}
                </Text>
                <Text style={[s.miniLabel, { fontSize: scaleFont(isTablet ? 12 : 10) }]}>{label}</Text>
            </View>
        </View>
    );

    const renderPurchasesTab = () => {
        const isConfig = activeSubTab === 'configurable';
        const prixData = isConfig ? (safeStats.prixAchatParProduitData || []) : (safeStats.prixAchatParProduitDataNonConfig || []);
        const dateData = isConfig ? (safeStats.achatsParDateData || []) : (safeStats.achatsParDateDataNonConfig || []);
        const achatsParMois = safeStats.achatsParMois || [];

        const produitNames = [...new Set(prixData.map(d => d.product_name))];
        const dates = [...new Set(prixData.map(d => d.purchase_date))].sort((a, b) => a.localeCompare(b));

        const lineColors = [CHART_COLORS.blue, CHART_COLORS.red, CHART_COLORS.green, CHART_COLORS.orange, CHART_COLORS.purple, CHART_COLORS.teal];

        const productLines = produitNames.slice(0, 6).map((name, idx) => ({
            label: name,
            data: dates.map(date => {
                const found = prixData.find(d => d.product_name === name && d.purchase_date === date);
                return found ? { value: r(found.purchase_price), label: date.slice(5) } : null;
            }).filter(Boolean),
            color: lineColors[idx % lineColors.length],
        }));

        const lineDatasets = productLines.map(pl => pl.data);

        const dateQuantities = dateData.map(d => ({
            value: r(d.total_quantity),
            label: d.purchase_date.slice(5),
        }));

        const monthlyLabels = achatsParMois.map(d => MONTHS_FR[(d.month - 1) % 12].slice(0, 3));
        const monthlyAmounts = achatsParMois.map(d => r(d.total_amount / 1000));
        const monthlyQtys = achatsParMois.map(d => r(d.total_quantity / 1000));

        return (
            <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.subTabRow}>
                    {PURCHASE_SUB_TABS.map(tab => (
                        <TouchableOpacity
                            key={tab.key}
                            style={[s.subTab, activeSubTab === tab.key && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                            onPress={() => setActiveSubTab(tab.key)}
                        >
                            <Text style={[s.subTabText, activeSubTab === tab.key && { color: '#fff' }]}>{tab.label}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <View style={s.statsRow}>
                    {renderStatCard('Total achats', safeStats.totalAchats, CHART_COLORS.red, 'truck-outline')}
                    {renderStatCard('Quantité totale', safeStats.quantiteTotale, CHART_COLORS.blue, 'cube-outline', false)}
                </View>

                {productLines.length > 0 && lineDatasets[0]?.length > 0 && (
                    <LineChartCard
                        title="Prix d'achat par produit"
                        data={lineDatasets[0] || []}
                        data2={lineDatasets[1] || undefined}
                        data3={lineDatasets[2] || undefined}
                        color={lineColors[0]}
                        color2={lineColors[1]}
                        color3={lineColors[2]}
                        height={isTablet ? 260 : 220}
                        yAxisSuffix=" MAD"
                        showLegend
                        legendLabels={productLines.slice(0, 3).map(p => p.label)}
                        curved
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}

                {lineDatasets[3] && (
                    <LineChartCard
                        title=""
                        data={lineDatasets[3] || []}
                        data2={lineDatasets[4] || undefined}
                        data3={lineDatasets[5] || undefined}
                        color={lineColors[3]}
                        color2={lineColors[4]}
                        color3={lineColors[5]}
                        height={isTablet ? 260 : 220}
                        yAxisSuffix=" MAD"
                        showLegend
                        legendLabels={productLines.slice(3, 6).map(p => p.label)}
                        curved
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}

                {dateQuantities.length > 0 && (
                    <LineChartCard
                        title={isConfig ? "Quantité achetée par date (Tonne)" : "Quantité achetée par date"}
                        data={dateQuantities}
                        color={CHART_COLORS.blue}
                        height={isTablet ? 240 : 200}
                        yAxisSuffix={isConfig ? " T" : ""}
                        curved
                        formatTooltip={v => fmt(v) + (isConfig ? ' T' : '')}
                    />
                )}

                {monthlyAmounts.length > 0 && (
                    <LineChartCard
                        title="Achats par mois"
                        data={monthlyAmounts.map((v, i) => ({ value: v, label: monthlyLabels[i] || '' }))}
                        data2={monthlyQtys.map((v, i) => ({ value: v, label: monthlyLabels[i] || '' }))}
                        color={CHART_COLORS.green}
                        color2={CHART_COLORS.purple}
                        height={isTablet ? 260 : 220}
                        yAxisSuffix=""
                        showLegend
                        legendLabels={['Montant (kMAD)', 'Quantité (T)']}
                        formatTooltip={v => fmt(v)}
                    />
                )}
            </View>
        );
    };

    const renderSalesTab = () => {
        const configurableSales = safeStats.ventesParProduitConfigurable || [];
        const nonConfigurableSales = safeStats.ventesParProduitNonConfigurable || [];
        const ventesParMois = safeStats.ventesParMois || [];

        const pieColors = [CHART_COLORS.blue, CHART_COLORS.green, CHART_COLORS.orange, CHART_COLORS.red, CHART_COLORS.purple, CHART_COLORS.teal];

        const pieData1 = configurableSales.slice(0, 6).map((d, i) => ({
            value: r(d.total_quantity),
            color: pieColors[i % pieColors.length],
            label: d.product_name,
        }));

        const pieData2 = nonConfigurableSales.slice(0, 6).map((d, i) => ({
            value: r(d.total_quantity),
            color: pieColors[(i + 3) % pieColors.length],
            label: d.product_name,
        }));

        const monthlyLabels = ventesParMois.map(d => MONTHS_FR[(d.month - 1) % 12].slice(0, 3));
        const monthlyAmounts = ventesParMois.map(d => r(d.total_amount));
        const monthlyQtys = ventesParMois.map(d => r(d.total_quantity));

        return (
            <View>
                <View style={s.statsRow}>
                    {renderStatCard('Total ventes', safeStats.totalVentes, CHART_COLORS.green, 'cart-outline')}
                    {renderStatCard('Qté vendue', safeStats.quantiteVenteTotale, CHART_COLORS.blue, 'cube-outline', false)}
                </View>

                <View style={isTablet ? s.pieRow : null}>
                    <PieChartCard
                        title="Top ventes - Configurables"
                        data={pieData1}
                        donut
                    />
                    {pieData2.length > 0 && (
                        <PieChartCard
                            title="Top ventes - Non configurables"
                            data={pieData2}
                            donut
                        />
                    )}
                </View>

                {monthlyAmounts.length > 0 && (
                    <LineChartCard
                        title="Ventes par mois"
                        data={monthlyAmounts.map((v, i) => ({ value: v, label: monthlyLabels[i] || '' }))}
                        data2={monthlyQtys.map((v, i) => ({ value: v, label: monthlyLabels[i] || '' }))}
                        color={CHART_COLORS.green}
                        color2={CHART_COLORS.blue}
                        height={isTablet ? 260 : 220}
                        yAxisSuffix=""
                        showLegend
                        legendLabels={['Montant (MAD)', 'Quantité']}
                        formatTooltip={v => fmt(v)}
                    />
                )}
            </View>
        );
    };

    const renderCreditsTab = () => {
        const creditsByMonth = safeStats.creditsByMonth || [];
        const creditsByWeek = safeStats.creditsByWeek || [];

        const monthlyLabels = creditsByMonth.map(d => MONTHS_FR[(d.month - 1) % 12].slice(0, 3));
        const monthlyCredits = creditsByMonth.map(d => r(d.total_credits));

        const weekLabels = creditsByWeek.map(d => 'S' + d.week);
        const weekCredits = creditsByWeek.map(d => r(d.total_credits));

        const diff = n(safeStats.totalCredit) - n(safeStats.totalDebit);

        return (
            <View>
                <View style={s.tripleRow}>
                    {renderStatCard('Total crédits', safeStats.totalCredit, CHART_COLORS.green, 'arrow-up-circle-outline')}
                    {renderStatCard('Total débits', safeStats.totalDebit, CHART_COLORS.red, 'arrow-down-circle-outline')}
                    {renderStatCard('Différence', diff, diff >= 0 ? CHART_COLORS.green : CHART_COLORS.red, 'trending-up')}
                </View>

                {monthlyCredits.length > 0 && (
                    <LineChartCard
                        title="Crédits par mois"
                        data={monthlyCredits.map((v, i) => ({ value: v, label: monthlyLabels[i] || '' }))}
                        color={CHART_COLORS.purple}
                        height={isTablet ? 240 : 200}
                        yAxisSuffix=" MAD"
                        curved
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}

                {weekCredits.length > 0 && (
                    <LineChartCard
                        title="Crédits par semaine"
                        data={weekCredits.map((v, i) => ({ value: v, label: weekLabels[i] || '' }))}
                        color={CHART_COLORS.orange}
                        height={isTablet ? 240 : 200}
                        yAxisSuffix=" MAD"
                        curved
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}
            </View>
        );
    };

    const renderBalancesTab = () => {
        const bbm = safeStats.balancesByMonth || {};
        const months = bbm.months || [];
        const credits = (bbm.credits || []).map(v => r(v));
        const debits = (bbm.debits || []).map(v => r(v));
        const charges = (bbm.charges || []).map(v => r(v));
        const sales = (bbm.sales || []).map(v => r(v));
        const purchases = (bbm.purchases || []).map(v => r(v));

        const shortMonths = months.map(m => {
            const parts = m.split(' ');
            return parts[0] ? parts[0].slice(0, 3) : m;
        });

        return (
            <View>
                {credits.length > 0 && (
                    <BarChartCard
                        title="Balance mensuelle"
                        data={credits.map((v, i) => ({ value: v, label: shortMonths[i] || '' }))}
                        data2={debits.map((v, i) => ({ value: v, label: shortMonths[i] || '' }))}
                        data3={charges.map((v, i) => ({ value: v, label: shortMonths[i] || '' }))}
                        color={CHART_COLORS.green}
                        color2={CHART_COLORS.red}
                        color3={CHART_COLORS.purple}
                        height={isTablet ? 280 : 240}
                        yAxisSuffix=""
                        showLegend
                        legendLabels={['Crédits', 'Débits', 'Charges']}
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}

                {sales.length > 0 && (
                    <BarChartCard
                        title="Ventes et achats mensuels"
                        data={sales.map((v, i) => ({ value: v, label: shortMonths[i] || '' }))}
                        data2={purchases.map((v, i) => ({ value: v, label: shortMonths[i] || '' }))}
                        color={CHART_COLORS.green}
                        color2={CHART_COLORS.orange}
                        height={isTablet ? 280 : 240}
                        yAxisSuffix=""
                        showLegend
                        legendLabels={['Ventes', 'Achats']}
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}
            </View>
        );
    };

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
                    <View style={s.summaryBar}>
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.success }]}>
                                {fmt(safeStats.totalVentes)}
                            </Text>
                            <Text style={s.summaryLabel}>Ventes</Text>
                        </View>
                        <View style={s.summaryDivider} />
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.danger }]}>
                                {fmt(safeStats.totalAchats)}
                            </Text>
                            <Text style={s.summaryLabel}>Achats</Text>
                        </View>
                        <View style={s.summaryDivider} />
                        <View style={s.summaryItem}>
                            <Text style={[s.summaryVal, { color: colors.warning }]}>
                                {fmt(n(safeStats.totalCredit) - n(safeStats.totalDebit))}
                            </Text>
                            <Text style={s.summaryLabel}>Différence</Text>
                        </View>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.tabRow}
                    >
                        {TABS.map(tab => (
                            <TouchableOpacity
                                key={tab.key}
                                style={[s.tab, activeTab === tab.key && s.tabActive]}
                                onPress={() => setActiveTab(tab.key)}
                            >
                                <Ionicons
                                    name={tab.icon}
                                    size={scaleSize(isTablet ? 18 : 16)}
                                    color={activeTab === tab.key ? '#fff' : colors.textMuted}
                                />
                                <Text style={[s.tabText, activeTab === tab.key && s.tabTextActive]}>
                                    {tab.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {activeTab === 'purchases' && renderPurchasesTab()}
                    {activeTab === 'sales' && renderSalesTab()}
                    {activeTab === 'credits' && renderCreditsTab()}
                    {activeTab === 'balances' && renderBalancesTab()}
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet, SW) => {
    const PAD = scaleSize(isTablet ? 24 : 16);

    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

        summaryBar: {
            flexDirection: 'row', backgroundColor: colors.card,
            borderBottomWidth: 1, borderBottomColor: colors.border,
            paddingVertical: scaleSize(12),
        },
        summaryItem: { flex: 1, alignItems: 'center' },
        summaryVal: { fontSize: scaleFont(isTablet ? 17 : 15), fontWeight: '800' },
        summaryLabel: { fontSize: scaleFont(isTablet ? 11 : 10), color: colors.textMuted, marginTop: scaleSize(2) },
        summaryDivider: { width: 1, backgroundColor: colors.border, marginVertical: scaleSize(4) },

        tabRow: {
            flexDirection: 'row', backgroundColor: colors.card,
            paddingHorizontal: PAD, paddingVertical: scaleSize(10),
            gap: scaleSize(8), borderBottomWidth: 1, borderBottomColor: colors.border,
        },
        tab: {
            flexDirection: 'row', alignItems: 'center', gap: scaleSize(5),
            paddingHorizontal: scaleSize(isTablet ? 16 : 12),
            paddingVertical: scaleSize(isTablet ? 10 : 8),
            borderRadius: scaleSize(10), backgroundColor: colors.surface2,
            borderWidth: 1, borderColor: colors.border,
        },
        tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
        tabText: { fontSize: scaleFont(isTablet ? 13 : 12), fontWeight: '600', color: colors.textMuted },
        tabTextActive: { color: '#fff' },

        subTabRow: {
            flexDirection: 'row', paddingHorizontal: PAD,
            paddingVertical: scaleSize(12), gap: scaleSize(8),
        },
        subTab: {
            paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(7),
            borderRadius: scaleSize(20), borderWidth: 1, borderColor: colors.border,
            backgroundColor: colors.card,
        },
        subTabText: { fontSize: scaleFont(12), color: colors.textMuted, fontWeight: '600' },

        statsRow: {
            flexDirection: 'row', paddingHorizontal: PAD,
            gap: scaleSize(10), marginBottom: scaleSize(16),
        },
        tripleRow: {
            flexDirection: 'row', paddingHorizontal: PAD,
            gap: scaleSize(8), marginBottom: scaleSize(16),
        },

        pieRow: {
            flexDirection: 'row', flexWrap: 'wrap',
        },

        miniCard: {
            flex: 1, flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.card, borderRadius: scaleSize(12),
            borderWidth: 1, borderColor: colors.border,
            padding: scaleSize(12), gap: scaleSize(10),
            elevation: 1, shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.04, shadowRadius: 4,
        },
        miniIconWrap: {
            width: scaleSize(36), height: scaleSize(36),
            borderRadius: scaleSize(10),
            justifyContent: 'center', alignItems: 'center',
        },
        miniBody: { flex: 1 },
        miniValue: { fontWeight: '800' },
        miniLabel: { color: colors.textMuted, fontWeight: '500', marginTop: scaleSize(2) },

        errWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: scaleSize(32) },
        errIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16) },
        errTitle: { fontSize: scaleFont(18), fontWeight: '700', color: colors.text, marginBottom: scaleSize(8) },
        errMsg: { fontSize: scaleFont(14), color: colors.textMuted, textAlign: 'center', marginBottom: scaleSize(22), lineHeight: scaleSize(22) },
    });
};

export default StatisticsScreen;
