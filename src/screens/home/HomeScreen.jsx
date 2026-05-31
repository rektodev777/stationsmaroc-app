import React, { useCallback, useState, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet,
    TouchableOpacity, StatusBar, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getCurrentUser } from '../../services/authService';
import { getBalance } from '../../services/balanceService';
import { getDashboardData } from '../../services/dashboardService';
import { useAppTheme } from '../../theme/theme';
import SkeletonLoader from '../../components/SkeletonLoader';
import Header from '../../components/Header';

// Responsive screen width — re-read on every render so rotation is handled
const getSW = () => Dimensions.get('window').width;

const STATS_CONFIG = [
    { key: 'users', title: 'Utilisateurs', iconName: 'account-group', screen: 'User', accent: '#6C63FF' },
    { key: 'bornes', title: 'Bornes', iconName: 'gas-station', screen: 'Borne', accent: '#00C48C' },
    { key: 'products', title: 'Produits', iconName: 'package-variant', screen: 'Product', accent: '#FF6B6B' },
    { key: 'categories', title: 'Catégories', iconName: 'shape', screen: 'Category', accent: '#FFB946' },
    { key: 'customers', title: 'Clients', iconName: 'account-multiple', screen: 'Customer', accent: '#0095FF' },
    { key: 'suppliers', title: 'Fournisseurs', iconName: 'truck-delivery', screen: 'Supplier', accent: '#FF7AC6' },
];

const HomeScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();

    // Track screen width for rotation support
    const [screenWidth, setScreenWidth] = useState(getSW());
    useEffect(() => {
        const sub = Dimensions.addEventListener('change', ({ window }) => setScreenWidth(window.width));
        return () => sub?.remove();
    }, []);

    const [user, setUser] = useState(null);
    const [balance, setBalance] = useState(null);
    const [stats, setStats] = useState({ users: 0, bornes: 0, products: 0, categories: 0, customers: 0, suppliers: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [activeCard, setActiveCard] = useState(0);

    const fetchData = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) setLoading(true);
            setError(null);
            const userData = await getCurrentUser();
            setUser(userData);
            const [balData, dashData] = await Promise.all([
                getBalance(navigation).catch(() => null),
                getDashboardData().catch(() => null),
            ]);
            if (balData) setBalance(balData);
            if (dashData) setStats({
                users: dashData.users || 0,
                bornes: dashData.bornes || 0,
                products: dashData.products || 0,
                categories: dashData.categories || 0,
                customers: dashData.customers || 0,
                suppliers: dashData.suppliers || 0,
            });
        } catch (e) {
            setError(e.message || 'Erreur de chargement');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useEffect(() => { fetchData(); }, [fetchData]);
    useFocusEffect(useCallback(() => { if (!loading) fetchData(false); }, [fetchData]));

    const fmt = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const total = (parseFloat(balance?.bank_balance) || 0) + (parseFloat(balance?.cash_balance) || 0);
    const s = makeStyles(colors, scaleSize, scaleFont, isTablet, screenWidth);

    const CARDS = [
        { label: 'Bancaire', sub: 'Solde banque', val: balance?.bank_balance, icon: 'card-outline' },
        { label: 'Espèces', sub: 'Caisse', val: balance?.cash_balance, icon: 'cash-outline' },
        { label: 'Total', sub: 'Tous comptes', val: total, icon: 'wallet-outline' },
    ];

    if (error && !loading) return (
        <SafeAreaView style={s.container}>
            <Header title="" showBackButton={false} showMenuButton />
            <View style={s.errWrap}>
                <View style={[s.errIcon, { backgroundColor: colors.primarySoft }]}>
                    <Ionicons name="cloud-offline-outline" size={scaleSize(36)} color={colors.primary} />
                </View>
                <Text style={s.errTitle}>Connexion impossible</Text>
                <Text style={s.errMsg}>{error}</Text>
                <TouchableOpacity style={[s.retryBtn, { backgroundColor: colors.primary }]} onPress={() => fetchData()}>
                    <Text style={s.retryText}>Réessayer</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );

    return (
        <View style={s.container}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />
            <Header title="" showBackButton={false} showMenuButton
                rightComponent={
                    <TouchableOpacity style={s.settingsBtn} onPress={() => navigation.navigate('Settings')}>
                        <Ionicons name="settings-outline" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                }
            />

            {loading && !refreshing ? <SkeletonLoader /> : (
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

                    {/* ── Greeting ── */}
                    <View style={s.greetRow}>
                        <View style={s.greetLeft}>
                            <View style={[s.avatar, { backgroundColor: colors.primary }]}>
                                <Text style={s.avatarTxt}>
                                    {user?.name ? user.name.charAt(0).toUpperCase() : '?'}
                                </Text>
                            </View>
                            <View>
                                <Text style={s.greeting}>Bonjour</Text>
                                <Text style={s.username} numberOfLines={1}>{user?.name ?? '...'}</Text>
                            </View>
                        </View>
                        <View style={[s.dateBadge, { backgroundColor: colors.primarySoft }]}>
                            <Text style={[s.dateText, { color: colors.primary }]}>
                                {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                            </Text>
                        </View>
                    </View>

                    {/* ── Balance cards ── */}
                    {balance && (
                        <View style={s.section}>
                            <View style={s.sectionHead}>
                                <Text style={s.sectionTitle}>SOLDES</Text>
                                <TouchableOpacity onPress={() => navigation.navigate('Balance')}>
                                    <Text style={[s.seeAll, { color: colors.primary }]}>Voir tout →</Text>
                                </TouchableOpacity>
                            </View>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={{ gap: scaleSize(12) }}
                                decelerationRate="fast"
                                snapToInterval={s.__balW + scaleSize(12)}
                                snapToAlignment="start"
                            >
                                {CARDS.map((card, idx) => (
                                    <TouchableOpacity
                                        key={card.label}
                                        style={[s.bankCard, activeCard === idx && s.bankCardActive]}
                                        onPress={() => { setActiveCard(idx); navigation.navigate('Balance'); }}
                                        activeOpacity={0.92}
                                    >
                                        <View style={s.cardDec1} />
                                        <View style={s.cardDec2} />
                                        <View style={s.cardTop}>
                                            <View style={s.cardIconWrap}>
                                                <Ionicons name={card.icon} size={scaleSize(20)} color="#fff" />
                                            </View>
                                            <View style={s.cardBadge}>
                                                <Text style={s.cardBadgeTxt}>MAD</Text>
                                            </View>
                                        </View>
                                        <Text style={s.cardSub}>{card.sub}</Text>
                                        <Text style={s.cardAmt} numberOfLines={1} adjustsFontSizeToFit>
                                            {fmt(card.val)}
                                        </Text>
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
                    )}

                    {/* ── Stats grid — 2 par ligne ── */}
                    <View style={s.section}>
                        <Text style={s.sectionTitle}>APERÇU GÉNÉRAL</Text>
                        <View style={s.statsGrid}>
                            {STATS_CONFIG.map(st => (
                                <TouchableOpacity
                                    key={st.key}
                                    style={s.statCard}
                                    onPress={() => navigation.navigate(st.screen)}
                                    activeOpacity={0.78}
                                >
                                    {/* Left accent bar (même pattern que PurchaseScreen cardAccent) */}
                                    <View style={[s.statAccent, { backgroundColor: st.accent }]} />

                                    <View style={s.statBody}>
                                        {/* Icon + value row */}
                                        <View style={s.statTopRow}>
                                            <View style={[s.statIconBubble, { backgroundColor: st.accent + '18' }]}>
                                                <MaterialCommunityIcons
                                                    name={st.iconName}
                                                    size={scaleSize(20)}
                                                    color={st.accent}
                                                />
                                            </View>
                                            <Text style={[s.statValue, { color: st.accent }]}>
                                                {stats[st.key]}
                                            </Text>
                                        </View>
                                        {/* Label + arrow */}
                                        <View style={s.statBottomRow}>
                                            <Text style={s.statLabel} numberOfLines={1}>{st.title}</Text>
                                            <Ionicons
                                                name="chevron-forward"
                                                size={scaleSize(14)}
                                                color={colors.textMuted}
                                            />
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                </ScrollView>
            )}
        </View>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet, SW) => {
    const PAD = scaleSize(isTablet ? 24 : 16);
    const GAP = scaleSize(10);
    const STAT_W = (SW - PAD * 2 - GAP) / 2;
    const BAL_W = isTablet ? SW * 0.42 : SW * 0.76;

    return {
        // expose BAL_W so JSX snapToInterval can read it
        __balW: BAL_W,
        ...StyleSheet.create({
            container: { flex: 1, backgroundColor: colors.background },
            settingsBtn: {
                width: scaleSize(36), height: scaleSize(36), borderRadius: scaleSize(10),
                justifyContent: 'center', alignItems: 'center',
                backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
            },

            // ── Stats bar (same as PurchaseScreen) ──
            statsBar: {
                flexDirection: 'row',
                backgroundColor: colors.card,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                paddingVertical: scaleSize(12),
            },
            statsBarItem: { flex: 1, alignItems: 'center' },
            statsBarNum: { fontSize: scaleFont(20), fontWeight: '800' },
            statsBarLabel: { fontSize: scaleFont(11), color: colors.textMuted, marginTop: scaleSize(2) },

            // ── Greeting ──
            greetRow: {
                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                paddingHorizontal: PAD, paddingTop: scaleSize(14), paddingBottom: scaleSize(4),
            },
            greetLeft: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(12) },
            avatar: { width: scaleSize(44), height: scaleSize(44), borderRadius: scaleSize(22), justifyContent: 'center', alignItems: 'center' },
            avatarTxt: { color: '#fff', fontWeight: '700', fontSize: scaleFont(18) },
            greeting: { fontSize: scaleFont(12), color: colors.textMuted },
            username: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text, maxWidth: SW * 0.55 },
            dateBadge: { borderRadius: scaleSize(10), paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(6) },
            dateText: { fontSize: scaleFont(12), fontWeight: '700', textTransform: 'capitalize' },

            // ── Sections ──
            section: { paddingHorizontal: PAD, paddingTop: scaleSize(16) },
            sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(12) },
            sectionTitle: { fontSize: scaleFont(11), fontWeight: '700', color: colors.textMuted, letterSpacing: 1.2, marginBottom: scaleSize(10) },
            seeAll: { fontSize: scaleFont(13), fontWeight: '600' },

            // ── Balance card ──
            bankCard: {
                width: BAL_W, backgroundColor: colors.primary,
                borderRadius: scaleSize(20), padding: scaleSize(20),
                overflow: 'hidden', elevation: 5,
                shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.3, shadowRadius: 12, opacity: 0.88,
            },
            bankCardActive: { opacity: 1, elevation: 8 },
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

            // ── Stat cards — 2 par ligne, même pattern que PurchaseScreen cards ──
            statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
            statCard: {
                width: STAT_W,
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
            // Left accent bar — identical to PurchaseScreen cardAccent
            statAccent: { width: scaleSize(4) },
            statBody: {
                flex: 1,
                paddingHorizontal: scaleSize(12),
                paddingVertical: scaleSize(12),
                gap: scaleSize(8),
            },
            statTopRow: {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
            },
            statIconBubble: {
                width: scaleSize(38), height: scaleSize(38),
                borderRadius: scaleSize(10),
                justifyContent: 'center', alignItems: 'center',
            },
            statValue: {
                fontSize: scaleFont(22),
                fontWeight: '800',
                lineHeight: scaleFont(26),
            },
            statBottomRow: {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
            },
            statLabel: {
                fontSize: scaleFont(12),
                color: colors.textMuted,
                fontWeight: '600',
                flexShrink: 1,
            },

            // ── Error ──
            errWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: scaleSize(32) },
            errIcon: { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16) },
            errTitle: { fontSize: scaleFont(18), fontWeight: '700', color: colors.text, marginBottom: scaleSize(8) },
            errMsg: { fontSize: scaleFont(14), color: colors.textMuted, textAlign: 'center', marginBottom: scaleSize(22), lineHeight: scaleSize(22) },
            retryBtn: { borderRadius: scaleSize(12), paddingVertical: scaleSize(13), paddingHorizontal: scaleSize(30) },
            retryText: { color: '#fff', fontSize: scaleFont(14), fontWeight: '700' },
        }),
    };
};

export default HomeScreen;