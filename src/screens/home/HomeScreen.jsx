import React, { useCallback, useState, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet, SafeAreaView,
    TouchableOpacity, StatusBar, RefreshControl, Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getCurrentUser } from '../../services/authService';
import { getBalance } from '../../services/balanceService';
import { getDashboardData } from '../../services/dashboardService';
import { ROLES } from '../../constants';
import { useAppTheme } from '../../theme/theme';
import SkeletonLoader from '../../components/SkeletonLoader';
import StatCard from '../../components/StatCard';
import Header from '../../components/Header';

const { width: SW } = Dimensions.get('window');

const STATS_CONFIG = [
    { key: 'users',      title: 'Utilisateurs', iconName: 'account-group',    screen: 'User'     },
    { key: 'bornes',     title: 'Bornes',        iconName: 'gas-station',      screen: 'Borne'    },
    { key: 'products',   title: 'Produits',      iconName: 'package-variant',  screen: 'Product'  },
    { key: 'categories', title: 'Catégories',    iconName: 'shape',            screen: 'Category' },
    { key: 'customers',  title: 'Clients',       iconName: 'account-multiple', screen: 'Customer' },
    { key: 'suppliers',  title: 'Fournisseurs',  iconName: 'truck-delivery',   screen: 'Supplier' },
];

const MENU_SECTIONS = [
    {
        title: 'ACHATS', roleKey: 'purchase',
        items: [
            { label: 'Fournisseurs', icon: 'truck-delivery',  screen: 'Supplier' },
            { label: 'Achats',       icon: 'cart-arrow-down', screen: 'Purchase' },
            { label: 'Paiements',    icon: 'cash-multiple',   screen: 'Payment'  },
        ],
    },
    {
        title: 'VENTES', roleKey: 'all',
        items: [
            { label: 'Ventes',  icon: 'cart-arrow-up', screen: 'Sale'        },
            { label: 'Charges', icon: 'cash-minus',    screen: 'Charge'      },
            { label: 'Crédits', icon: 'bank-transfer', screen: 'Transaction' },
        ],
    },
    {
        title: 'CONFIGURATION', roleKey: 'config',
        items: [
            { label: 'Catégories',  icon: 'shape',           screen: 'Category'    },
            { label: 'Sous-catég.', icon: 'layers-triple',   screen: 'SubCategory' },
            { label: 'Produits',    icon: 'package-variant', screen: 'Product'     },
            { label: 'Bornes',      icon: 'gas-station',     screen: 'Borne'       },
            { label: 'Stock',       icon: 'warehouse',       screen: 'Stock'       },
        ],
    },
    {
        title: 'ADMINISTRATION', roleKey: 'admin',
        items: [
            { label: 'Balance',      icon: 'bank',             screen: 'Balance',  roleKey: 'stats'    },
            { label: 'Transferts',   icon: 'bank-transfer',    screen: 'Transfer'                      },
            { label: 'Clients',      icon: 'account-group',    screen: 'Customer'                      },
            { label: 'Sessions',     icon: 'monitor',          screen: 'Sessions', roleKey: 'partners' },
            { label: 'Partenaires',  icon: 'domain',           screen: 'Partners', roleKey: 'partners' },
            { label: 'Utilisateurs', icon: 'account-multiple', screen: 'User',     roleKey: 'users'    },
        ],
    },
];

const HomeScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet, cols } = useAppTheme();

    const [user,       setUser]       = useState(null);
    const [balance,    setBalance]    = useState(null);
    const [stats,      setStats]      = useState({ users:0, bornes:0, products:0, categories:0, customers:0, suppliers:0 });
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error,      setError]      = useState(null);

    const hasRole = useCallback((...roles) => {
        if (!user?.roles) return false;
        const ur = Array.isArray(user.roles) ? user.roles : [user.roles];
        return roles.some(r => ur.includes(r));
    }, [user]);

    const canAccess = useCallback((roleKey) => {
        if (!roleKey || roleKey === 'all') return true;
        if (roleKey === 'purchase') return hasRole(ROLES.SYSADMIN, ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.GERANT, ROLES.AGENT_SUPPORT);
        if (roleKey === 'config')   return hasRole(ROLES.SYSADMIN, ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.AGENT_SUPPORT);
        if (roleKey === 'admin')    return hasRole(ROLES.SYSADMIN, ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.GERANT, ROLES.AGENT_SUPPORT);
        if (roleKey === 'stats')    return hasRole(ROLES.SUPERADMIN, ROLES.ADMIN);
        if (roleKey === 'partners') return hasRole(ROLES.SYSADMIN, ROLES.AGENT_SUPPORT);
        if (roleKey === 'users')    return hasRole(ROLES.SUPERADMIN, ROLES.SYSADMIN, ROLES.ADMIN, ROLES.GERANT);
        return true;
    }, [hasRole]);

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
            if (balData)  setBalance(balData);
            if (dashData) setStats({
                users:      dashData.users      || 0,
                bornes:     dashData.bornes      || 0,
                products:   dashData.products    || 0,
                categories: dashData.categories  || 0,
                customers:  dashData.customers   || 0,
                suppliers:  dashData.suppliers   || 0,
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

    const fmt   = v => parseFloat(v || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const total = (parseFloat(balance?.bank_balance) || 0) + (parseFloat(balance?.cash_balance) || 0);
    const s     = makeStyles(colors, scaleSize, scaleFont, isTablet, cols);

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
        <SafeAreaView style={s.container}>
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
                        <RefreshControl refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchData(false); }}
                            colors={[colors.primary]} tintColor={colors.primary}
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
                    </View>

                    {/* ── Balance cards (horizontal scroll) ── */}
                    {balance && (
                        <View style={s.section}>
                            <View style={s.sectionHead}>
                                <Text style={s.sectionTitle}>SOLDES</Text>
                                <TouchableOpacity onPress={() => navigation.navigate('Balance')}>
                                    <Text style={[s.seeAll, { color: colors.primary }]}>Voir tout →</Text>
                                </TouchableOpacity>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: scaleSize(12) }}>
                                {[
                                    { label: 'Bancaire', sub: 'Solde banque',  val: balance.bank_balance, icon: 'card-outline'   },
                                    { label: 'Espèces',  sub: 'Caisse',        val: balance.cash_balance, icon: 'cash-outline'   },
                                    { label: 'Total',    sub: 'Tous comptes',  val: total,                icon: 'wallet-outline' },
                                ].map(b => (
                                    <TouchableOpacity key={b.label} style={s.balCard} onPress={() => navigation.navigate('Balance')} activeOpacity={0.8}>
                                        {/* Card chip strip */}
                                        <View style={s.balStrip} />
                                        <View style={s.balCardInner}>
                                            <View style={s.balCardTop}>
                                                <View style={[s.balIconWrap, { backgroundColor: colors.primarySoft }]}>
                                                    <Ionicons name={b.icon} size={scaleSize(18)} color={colors.primary} />
                                                </View>
                                                <View style={s.balChip}>
                                                    <Text style={s.balChipTxt}>MAD</Text>
                                                </View>
                                            </View>
                                            <Text style={s.balSub}>{b.sub}</Text>
                                            <Text style={s.balAmt} numberOfLines={1}>{fmt(b.val)}</Text>
                                            <Text style={s.balLabel}>{b.label}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* ── Stats grid ── */}
                    <View style={s.section}>
                        <Text style={s.sectionTitle}>APERÇU GÉNÉRAL</Text>
                        <View style={s.statsGrid}>
                            {STATS_CONFIG.map(st => (
                                <StatCard
                                    key={st.key}
                                    title={st.title}
                                    value={stats[st.key]}
                                    color={colors.primary}
                                    iconName={st.iconName}
                                    onPress={() => navigation.navigate(st.screen)}
                                />
                            ))}
                        </View>
                    </View>

                    {/* ── Menu sections ── */}
                    {/* {MENU_SECTIONS.map(section => {
                        if (!canAccess(section.roleKey)) return null;
                        const items = section.items.filter(i => !i.roleKey || canAccess(i.roleKey));
                        if (!items.length) return null;
                        return (
                            <View key={section.title} style={s.section}>
                                <Text style={s.sectionTitle}>{section.title}</Text>
                                <View style={s.menuGrid}>
                                    {items.map(item => (
                                        <TouchableOpacity key={item.screen} style={s.menuTile}
                                            onPress={() => navigation.navigate(item.screen)} activeOpacity={0.7}>
                                            <View style={[s.tileIcon, { backgroundColor: colors.primarySoft }]}>
                                                <MaterialCommunityIcons name={item.icon} size={scaleSize(22)} color={colors.primary} />
                                            </View>
                                            <Text style={s.tileLabel} numberOfLines={2}>{item.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        );
                    })} */}
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet, cols) => {
    const PAD    = scaleSize(isTablet ? 24 : 16);
    const GAP    = scaleSize(10);
    const TILE_W = (SW - PAD * 2 - GAP * (cols - 1)) / cols;
    const BAL_W  = isTablet ? scaleSize(220) : SW * 0.62;

    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        settingsBtn: {
            width: scaleSize(36), height: scaleSize(36), borderRadius: scaleSize(10),
            justifyContent: 'center', alignItems: 'center',
            backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
        },

        // Greeting
        greetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: scaleSize(16), paddingBottom: scaleSize(4) },
        greetLeft:{ flexDirection: 'row', alignItems: 'center', gap: scaleSize(12) },
        avatar:   { width: scaleSize(42), height: scaleSize(42), borderRadius: scaleSize(21), justifyContent: 'center', alignItems: 'center' },
        avatarTxt:{ color: '#fff', fontWeight: '700', fontSize: scaleFont(17) },
        greeting: { fontSize: scaleFont(12), color: colors.textMuted },
        username: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text, maxWidth: SW * 0.55 },

        // Section
        section:      { paddingHorizontal: PAD, paddingTop: scaleSize(20) },
        sectionHead:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(12) },
        sectionTitle: { fontSize: scaleFont(11), fontWeight: '700', color: colors.textMuted, letterSpacing: 1.2, marginBottom: scaleSize(10) },
        seeAll:       { fontSize: scaleFont(13), fontWeight: '600' },

        // Balance cards — style "carte bancaire"
        balCard: {
            width: BAL_W,
            backgroundColor: colors.primary,
            borderRadius: scaleSize(18),
            overflow: 'hidden',
            elevation: 4,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
        },
        balStrip: {
            height: scaleSize(6),
            backgroundColor: 'rgba(255,255,255,0.2)',
        },
        balCardInner: { padding: scaleSize(18) },
        balCardTop:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(16) },
        balIconWrap:  { width: scaleSize(36), height: scaleSize(36), borderRadius: scaleSize(10), justifyContent: 'center', alignItems: 'center' },
        balChip:      { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: scaleSize(6), paddingHorizontal: scaleSize(8), paddingVertical: scaleSize(3) },
        balChipTxt:   { fontSize: scaleFont(11), color: '#fff', fontWeight: '700', letterSpacing: 0.5 },
        balSub:       { fontSize: scaleFont(11), color: 'rgba(255,255,255,0.65)', marginBottom: scaleSize(4) },
        balAmt:       { fontSize: scaleFont(isTablet ? 26 : 22), fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
        balLabel:     { fontSize: scaleFont(13), color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginTop: scaleSize(2) },

        // Stats
        statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },

        // Menu
        menuGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
        menuTile: {
            width: TILE_W, backgroundColor: colors.card,
            borderRadius: scaleSize(14), padding: scaleSize(14),
            alignItems: 'center', borderWidth: 1, borderColor: colors.border, elevation: 1,
        },
        tileIcon: {
            width: scaleSize(46), height: scaleSize(46), borderRadius: scaleSize(12),
            justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(8),
        },
        tileLabel: { fontSize: scaleFont(12), fontWeight: '600', color: colors.text, textAlign: 'center' },

        // Error
        errWrap:  { flex: 1, justifyContent: 'center', alignItems: 'center', padding: scaleSize(32) },
        errIcon:  { width: scaleSize(70), height: scaleSize(70), borderRadius: scaleSize(35), justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16) },
        errTitle: { fontSize: scaleFont(18), fontWeight: '700', color: colors.text, marginBottom: scaleSize(8) },
        errMsg:   { fontSize: scaleFont(14), color: colors.textMuted, textAlign: 'center', marginBottom: scaleSize(22), lineHeight: scaleSize(22) },
        retryBtn: { borderRadius: scaleSize(12), paddingVertical: scaleSize(13), paddingHorizontal: scaleSize(30) },
        retryText:{ color: '#fff', fontSize: scaleFont(14), fontWeight: '700' },
    });
};

export default HomeScreen;