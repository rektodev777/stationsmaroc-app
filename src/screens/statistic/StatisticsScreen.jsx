import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet, TouchableOpacity,
    RefreshControl, useWindowDimensions,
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
import StatisticsSkeleton from '../../components/skeletons/StatisticsSkeleton';

// 🔥 Icônes corrigées
const TABS = [
    { key: 'purchases', label: 'Achats', icon: 'cart-outline' },
    { key: 'sales', label: 'Ventes', icon: 'cash-outline' },
    { key: 'credits', label: 'Crédits', icon: 'card-outline' },
    { key: 'balances', label: 'Balances', icon: 'wallet-outline' },
];

const PURCHASE_SUB_TABS = [
    { key: 'configurable', label: 'Configurables' },
    { key: 'nonConfigurable', label: 'Non configurables' },
];

// 🔥 Composant EmptyState pour afficher un message centré avec icône
const EmptyState = ({ icon, title, subtitle, colors }) => {
    const s = emptyStateStyles(colors, scaleSize, scaleFont);
    return (
        <View style={s.container}>
            <View style={[s.iconContainer, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={icon} size={scaleSize(48)} color={colors.primary} />
            </View>
            <Text style={s.title}>{title}</Text>
            {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
        </View>
    );
};

const emptyStateStyles = (colors, scaleSize, scaleFont) => StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: scaleSize(32),
        minHeight: scaleSize(300),
    },
    iconContainer: {
        width: scaleSize(64),
        height: scaleSize(64),
        borderRadius: scaleSize(20),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: scaleSize(16),
    },
    title: {
        fontSize: scaleFont(18),
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
        marginBottom: scaleSize(4),
    },
    subtitle: {
        fontSize: scaleFont(14),
        color: colors.textMuted,
        textAlign: 'center',
    },
});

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
            <View style={{ flex: 1 }}>
                <EmptyState
                    icon="lock-closed-outline"
                    title="Accès restreint"
                    subtitle="Vous n'avez pas la permission de consulter les statistiques."
                    colors={colors}
                />
            </View>
        </SafeAreaView>
    );

    // 🔥 Skeleton Loader
    if (loading && !refreshing) {
        return (
            <SafeAreaView style={s.container}>
                <Header title="Statistiques" showBackButton />
                <StatisticsSkeleton />
            </SafeAreaView>
        );
    }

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

    const processBalancesByMonth = (balancesData) => {
        if (!balancesData || !balancesData.months) {
            return { months: [], credits: [], debits: [], charges: [], sales: [], purchases: [] };
        }
        return {
            months: balancesData.months || [],
            credits: (balancesData.credits || []).map(v => parseFloat(v) || 0),
            debits: (balancesData.debits || []).map(v => parseFloat(v) || 0),
            charges: (balancesData.charges || []).map(v => parseFloat(v) || 0),
            sales: (balancesData.sales || []).map(v => parseFloat(v) || 0),
            purchases: (balancesData.purchases || []).map(v => parseFloat(v) || 0),
        };
    };

    const processBalancesByWeek = (balancesData) => {
        if (!balancesData || !balancesData.weeks) {
            return { weeks: [], credits: [], debits: [], cash: [], bank: [] };
        }
        return {
            weeks: balancesData.weeks || [],
            credits: (balancesData.credits || []).map(v => parseFloat(v) || 0),
            debits: (balancesData.debits || []).map(v => parseFloat(v) || 0),
            cash: (balancesData.cash || []).map(v => parseFloat(v) || 0),
            bank: (balancesData.bank || []).map(v => parseFloat(v) || 0),
        };
    };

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

        const hasData = prixData.length > 0 || dateData.length > 0 || achatsParMois.length > 0;

        // 🔥 Empty state centré avec flex:1
        if (!hasData) {
            return (
                <View style={{ flex: 1 }}>
                    <EmptyState
                        icon="cart-outline"
                        title="Aucune donnée d'achat disponible"
                        subtitle="Commencez par enregistrer vos premiers achats"
                        colors={colors}
                    />
                </View>
            );
        }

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
                    {renderStatCard('Total achats', safeStats.totalAchats, CHART_COLORS.red, 'cart-outline')}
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

                {lineDatasets[3] && lineDatasets[3].length > 0 && (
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

        const hasData = configurableSales.length > 0 || nonConfigurableSales.length > 0 || ventesParMois.length > 0;

        // 🔥 Empty state centré avec flex:1
        if (!hasData) {
            return (
                <View style={{ flex: 1 }}>
                    <EmptyState
                        icon="cash-outline"
                        title="Aucune donnée de vente disponible"
                        subtitle="Commencez par enregistrer vos premières ventes"
                        colors={colors}
                    />
                </View>
            );
        }

        return (
            <View>
                <View style={s.statsRow}>
                    {renderStatCard('Total ventes', safeStats.totalVentes, CHART_COLORS.green, 'cash-outline')}
                    {renderStatCard('Qté vendue', safeStats.quantiteVenteTotale, CHART_COLORS.blue, 'cube-outline', false)}
                </View>

                <View style={screenWidth >= 768 ? s.pieRow : null}>
                    {pieData1.length > 0 && (
                        <PieChartCard
                            title="Top ventes - Configurables"
                            data={pieData1}
                            donut
                            cardWidth={screenWidth >= 768 ? screenWidth / 2 - scaleSize(48) : undefined}
                        />
                    )}
                    {pieData2.length > 0 && (
                        <PieChartCard
                            title="Top ventes - Non configurables"
                            data={pieData2}
                            donut
                            cardWidth={screenWidth >= 768 ? screenWidth / 2 - scaleSize(48) : undefined}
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

        const hasData = creditsByMonth.length > 0 || creditsByWeek.length > 0;

        // 🔥 Empty state centré avec flex:1
        if (!hasData) {
            return (
                <View style={{ flex: 1 }}>
                    <EmptyState
                        icon="card-outline"
                        title="Aucune donnée de crédit disponible"
                        subtitle="Commencez par enregistrer vos premiers crédits"
                        colors={colors}
                    />
                </View>
            );
        }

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
        const bbm = processBalancesByMonth(safeStats.balancesByMonth);
        const bbw = processBalancesByWeek(safeStats.balancesByWeekly);

        const { months, credits, debits, charges, sales, purchases } = bbm;
        const { weeks, credits: weekCredits, debits: weekDebits } = bbw;

        const shortMonths = months.map(m => {
            const parts = m.split(' ');
            return parts[0] ? parts[0].slice(0, 3) : m;
        });

        const hasData = months.length > 0 || weeks.length > 0;

        // 🔥 Empty state centré avec flex:1
        if (!hasData) {
            return (
                <View style={{ flex: 1 }}>
                    <EmptyState
                        icon="wallet-outline"
                        title="Aucune donnée de balance disponible"
                        subtitle="Commencez par enregistrer vos transactions"
                        colors={colors}
                    />
                </View>
            );
        }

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

                {weekCredits.length > 0 && (
                    <LineChartCard
                        title="Balance hebdomadaire"
                        data={weekCredits.map((v, i) => ({ value: v, label: weeks[i] || '' }))}
                        data2={weekDebits.map((v, i) => ({ value: v, label: weeks[i] || '' }))}
                        color={CHART_COLORS.green}
                        color2={CHART_COLORS.red}
                        height={isTablet ? 260 : 220}
                        yAxisSuffix=" MAD"
                        showLegend
                        legendLabels={['Crédits', 'Débits']}
                        formatTooltip={v => fmt(v) + ' MAD'}
                    />
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Statistiques" showBackButton />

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
                <View style={s.summarySection}>
                    <View style={s.sectionHeader}>
                        <View>
                            <Text style={s.sectionEyebrow}>INDICATEURS</Text>
                            <Text style={s.sectionTitle}>Résumé financier</Text>
                        </View>
                        <View style={s.sectionIcon}>
                            <Ionicons name="stats-chart-outline" size={scaleSize(18)} color={colors.primary} />
                        </View>
                    </View>
                    <View style={s.summaryBar}>
                        {[
                            { label: 'Ventes', value: safeStats.totalVentes, color: colors.success, icon: 'trending-up-outline' },
                            { label: 'Achats', value: safeStats.totalAchats, color: colors.danger, icon: 'cart-outline' },
                            { label: 'Différence', value: n(safeStats.totalCredit) - n(safeStats.totalDebit), color: colors.warning, icon: 'swap-horizontal-outline' },
                        ].map(metric => (
                            <View key={metric.label} style={s.summaryCard}>
                                <View style={[s.summaryIcon, { backgroundColor: metric.color + '18' }]}>
                                    <Ionicons name={metric.icon} size={scaleSize(15)} color={metric.color} />
                                </View>
                                <Text style={[s.summaryVal, { color: metric.color }]} numberOfLines={1} adjustsFontSizeToFit>
                                    {fmt(metric.value)}
                                </Text>
                                <Text style={s.summaryLabel} numberOfLines={1}>{metric.label}</Text>
                                <Text style={s.summaryCurrency}>MAD</Text>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={s.moduleHeading}>
                    <Text style={s.sectionTitle}>Analyse par module</Text>
                    <Text style={s.sectionHint}>Choisissez les données à explorer</Text>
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
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet, SW) => {
    const PAD = scaleSize(isTablet ? 24 : 16);

    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

        summaryBar: {
            flexDirection: 'row', gap: scaleSize(9),
        },
        summarySection: { paddingHorizontal: PAD, paddingTop: scaleSize(16), paddingBottom: scaleSize(8) },
        sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleSize(11) },
        sectionEyebrow: { color: colors.primary, fontSize: scaleFont(10), lineHeight: scaleFont(14), fontWeight: '700', letterSpacing: 0.7 },
        sectionTitle: { color: colors.text, fontSize: scaleFont(16), fontWeight: '700', marginTop: scaleSize(2) },
        sectionIcon: { width: scaleSize(38), height: scaleSize(38), borderRadius: scaleSize(11), alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
        summaryCard: {
            flex: 1, minWidth: 0, minHeight: scaleSize(112),
            backgroundColor: colors.card, borderRadius: scaleSize(14),
            borderWidth: 1, borderColor: colors.border, padding: scaleSize(10),
        },
        summaryIcon: { width: scaleSize(28), height: scaleSize(28), borderRadius: scaleSize(9), alignItems: 'center', justifyContent: 'center', marginBottom: scaleSize(7) },
        summaryVal: { fontSize: scaleFont(14), fontWeight: '800', fontVariant: ['tabular-nums'] },
        summaryLabel: { fontSize: scaleFont(10), color: colors.textMuted, fontWeight: '600', marginTop: scaleSize(3) },
        summaryCurrency: { position: 'absolute', top: scaleSize(16), right: scaleSize(10), color: colors.textMuted, fontSize: scaleFont(9), fontWeight: '700' },
        moduleHeading: { paddingHorizontal: PAD, paddingTop: scaleSize(12), paddingBottom: scaleSize(2) },
        sectionHint: { color: colors.textMuted, fontSize: scaleFont(12), marginTop: scaleSize(3) },

        tabRow: {
            flexDirection: 'row', paddingHorizontal: PAD, paddingVertical: scaleSize(10), gap: scaleSize(8),
        },
        tab: {
            flexDirection: 'row', alignItems: 'center', gap: scaleSize(5),
            paddingHorizontal: scaleSize(isTablet ? 16 : 13),
            paddingVertical: scaleSize(isTablet ? 10 : 9),
            borderRadius: scaleSize(20), backgroundColor: colors.card,
            borderWidth: 1, borderColor: colors.border,
        },
        tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
        tabText: { fontSize: scaleFont(isTablet ? 13 : 12), fontWeight: '600', color: colors.textSecondary },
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

        emptySection: {
            padding: scaleSize(40),
            alignItems: 'center',
            justifyContent: 'center',
        },
        emptySectionText: {
            fontSize: scaleFont(14),
            textAlign: 'center',
        },
    });
};

export default StatisticsScreen;
