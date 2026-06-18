import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Platform, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, MaterialIcons, FontAwesome, } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const SettingScreen = () => {
    const navigation = useNavigation();
    const { colors, isDarkMode, toggleTheme, isTablet } = useAppTheme();
    const { user, logout, hasPermission } = useAuth();

    const handleLogout = async () => {
        try { await logout(); navigation.replace('Login'); }
        catch (e) { console.warn(e); }
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);
    const PAD = scaleSize(isTablet ? 24 : 14);
    const nav = screen => () => navigation.navigate(screen);

    // Vérifications des permissions par module
    const canViewSuppliers = hasPermission('suppliers.index') || hasPermission('all');
    const canViewPurchases = hasPermission('purchases.index') || hasPermission('all');
    const canViewPurchasePayments = hasPermission('purchase-payments.index') || hasPermission('all');
    const canViewSales = hasPermission('sales.index') || hasPermission('all');
    const canViewCharges = hasPermission('charges.index') || hasPermission('all');
    const canViewCategories = hasPermission('categories.index') || hasPermission('all');
    const canViewSubCategories = hasPermission('subcategories.index') || hasPermission('all');
    const canViewProducts = hasPermission('products.index') || hasPermission('all');
    const canViewBornes = hasPermission('bornes.index') || hasPermission('all');
    const canViewStocks = hasPermission('stocks.index') || hasPermission('all');
    const canViewBalances = hasPermission('balances.index') || hasPermission('all');
    const canViewTransfers = hasPermission('transfers.index') || hasPermission('all');
    const canViewTransactions = hasPermission('transactions.index') || hasPermission('all');
    const canViewCustomers = hasPermission('customers.index') || hasPermission('all');
    const canViewUsers = hasPermission('users.index') || hasPermission('all');
    const canViewRoles = hasPermission('roles.index') || hasPermission('all');
    const canViewStatistics = hasPermission('statistics') || hasPermission('all');
    const canViewPartners = hasPermission('partners.index') || hasPermission('all');
    const canViewSessions = hasPermission('sessions.index') || hasPermission('all');
    const canViewInventories = hasPermission('inventories.index') || hasPermission('all');
    const canViewPermissions = hasPermission('permissions.index') || hasPermission('all');
    const canViewStations = hasPermission('stations.index') || hasPermission('all');

    return (
        <SafeAreaView style={s.container}>

            {/* ── Header ── */}
            <View style={s.header}>
                <Text style={s.headerTitle}>Paramètres</Text>
                <TouchableOpacity
                    style={s.closeBtn}
                    onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
                    hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                >
                    <Ionicons name="close" size={scaleSize(18)} color={colors.text} />
                </TouchableOpacity>
            </View>

            {/* ── Profile card ── */}
            <View style={s.profileCard}>
                <View style={[s.profileAvatar, { backgroundColor: colors.primary }]}>
                    <Text style={s.profileAvatarTxt}>
                        {user?.name ? user.name.charAt(0).toUpperCase() : '?'}
                    </Text>
                </View>
                <View style={s.profileInfo}>
                    <Text style={s.profileName} numberOfLines={1}>{user?.name ?? '...'}</Text>
                    <Text style={s.profileEmail} numberOfLines={1}>{user?.email ?? ''}</Text>
                    <View style={[s.rolePill, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[s.roleText, { color: colors.primary }]}>
                            {user?.roles
                                ? (() => {
                                    const r = Array.isArray(user.roles) ? user.roles[0] : user.roles;
                                    return typeof r === 'object' ? r?.name || 'Utilisateur' : r;
                                })()
                                : 'Utilisateur'}
                        </Text>
                    </View>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>

                {/* ── Apparence ── */}
                <SL title="APPARENCE" s={s} pad={PAD} />
                <View style={[s.themeRow, { marginHorizontal: PAD }]}>
                    <View style={s.themeLeft}>
                        <View style={[s.mIcon, { backgroundColor: colors.primarySoft }]}>
                            <Ionicons
                                name={isDarkMode ? 'moon-outline' : 'sunny-outline'}
                                size={scaleSize(17)} color={colors.primary}
                            />
                        </View>
                        <View>
                            <Text style={s.mLabel}>{isDarkMode ? 'Mode sombre' : 'Mode clair'}</Text>
                            <Text style={s.mSub}>Thème de l'interface</Text>
                        </View>
                    </View>
                    <Switch
                        value={isDarkMode} onValueChange={toggleTheme}
                        trackColor={{ false: colors.border, true: colors.primary + '60' }}
                        thumbColor={isDarkMode ? colors.primary : colors.card}
                        ios_backgroundColor={colors.border}
                    />
                </View>

                {/* ── Menu principal ── */}
                <SL title="MENU" s={s} pad={PAD} />
                <MI icon="home-outline" label="Tableau de bord" onPress={nav('Home')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} />

                {/* ── Gestion des Achats ── */}
                {(canViewSuppliers || canViewPurchases || canViewPurchasePayments) && (
                    <SL title="GESTION DES ACHATS" s={s} pad={PAD} />
                )}
                {canViewSuppliers && (
                    <MI icon="truck-delivery" label="Fournisseurs" onPress={nav('Supplier')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewPurchases && (
                    <MI icon="cart-arrow-down" label="Achats" onPress={nav('Purchase')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewPurchasePayments && (
                    <MI icon="cash-multiple" label="Paiements des crédits *" onPress={nav('Payment')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}

                {/* ── Gestion des Ventes ── */}
                {(canViewSales || canViewCharges) && (
                    <SL title="GESTION DES VENTES" s={s} pad={PAD} />
                )}
                {canViewSales && (
                    <MI icon="cart-arrow-up" label="Ventes *" onPress={nav('Sale')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewCharges && (
                    <MI icon="cash-minus" label="Charges *" onPress={nav('Charge')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}

                {/* ── Configuration ── */}
                {(canViewCategories || canViewSubCategories || canViewProducts || canViewBornes || canViewStocks) && (
                    <SL title="CONFIGURATION" s={s} pad={PAD} />
                )}
                {canViewCategories && (
                    <MI icon="shape" label="Catégories" onPress={nav('Category')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewSubCategories && (
                    <MI icon="layers-triple" label="Sous-catégories" onPress={nav('SubCategory')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewProducts && (
                    <MI icon="package-variant" label="Produits" onPress={nav('Product')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewBornes && (
                    <MI icon="gas-station" label="Bornes" onPress={nav('Borne')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewStocks && (
                    <MI icon="warehouse" label="Stock" onPress={nav('Stock')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}

                {/* ── Administration ── */}
                {(canViewBalances || canViewTransfers || canViewTransactions || canViewCustomers || canViewUsers || canViewRoles || canViewPartners || canViewSessions || canViewInventories || canViewPermissions || canViewStations) && (
                    <SL title="ADMINISTRATION" s={s} pad={PAD} />
                )}
                {canViewBalances && (
                    <MI icon="bank" label="Balance" onPress={nav('Balance')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewTransfers && (
                    <MI icon="bank-transfer" label="Transferts" onPress={nav('Transfer')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewTransactions && (
                    <MI icon="credit-card" label="Crédits" onPress={nav('Transaction')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isFA />
                )}
                {canViewCustomers && (
                    <MI icon="people-alt" label="Clients *" onPress={nav('Customer')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMI />
                )}
                {/* {canViewPartners && (
                    <MI icon="business" label="Partenaires" onPress={nav('Partners')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMI />
                )} */}
                {/* {canViewSessions && (
                    <MI icon="laptop" label="Sessions" onPress={nav('Sessions')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMI />
                )} */}
                {/* {canViewInventories && (
                    <MI icon="clipboard-list" label="Inventaire" onPress={nav('Inventory')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )} */}
                {/* {canViewPermissions && (
                    <MI icon="shield-checkmark-outline" label="Permissions" onPress={nav('Permission')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )} */}
                {/* {canViewStations && (
                    <MI icon="domain" label="Stations" onPress={nav('Station')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )} */}
                {canViewUsers && (
                    <MI icon="account-group" label="Utilisateurs *" onPress={nav('User')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}
                {canViewRoles && (
                    <MI icon="shield-account" label="Rôles" onPress={nav('Role')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                )}

                {/* ── Statistiques ── */}
                {canViewStatistics && (
                    <>
                        <SL title="STATISTIQUES" s={s} pad={PAD} />
                        <MI icon="chart-bar" label="Statistiques *" onPress={nav('Statistics')} s={s} colors={colors} scaleSize={scaleSize} pad={PAD} isMC />
                    </>
                )}

                {/* ── Compte ── */}
                <SL title="COMPTE" s={s} pad={PAD} />
                <MI
                    icon="log-out-outline" label="Se déconnecter"
                    onPress={handleLogout}
                    labelColor={colors.danger} iconColor={colors.danger} iconBg={colors.dangerSoft}
                    s={s} colors={colors} scaleSize={scaleSize} pad={PAD}
                />

                <View style={{ height: scaleSize(32) }} />
            </ScrollView>

            <Text style={s.version}>v1.0.1 — Station Maroc</Text>
        </SafeAreaView>
    );
};

const SL = ({ title, s, pad }) => (
    <Text style={[s.secLabel, { paddingHorizontal: pad }]}>{title}</Text>
);

const MI = ({ icon, label, onPress, labelColor, iconColor, iconBg, s, colors, scaleSize, pad, isMC, isMI, isFA }) => {
    const col = iconColor ?? colors.primary;
    const bg = iconBg ?? colors.primarySoft;
    const IconComp = isMC ? MaterialCommunityIcons : isMI ? MaterialIcons : isFA ? FontAwesome : Ionicons;
    return (
        <TouchableOpacity style={[s.menuItem, { marginHorizontal: pad }]} onPress={onPress} activeOpacity={0.7}>
            <View style={[s.mIcon, { backgroundColor: bg }]}>
                <IconComp name={icon} size={scaleSize(17)} color={col} />
            </View>
            <Text style={[s.mLabel, { flex: 1 }, labelColor && { color: labelColor }]}>{label}</Text>
            <Ionicons name="chevron-forward" size={scaleSize(15)} color={colors.textMuted} />
        </TouchableOpacity>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: scaleSize(20),
        paddingTop: scaleSize(12),
        paddingBottom: scaleSize(12),
        backgroundColor: colors.card,
        borderBottomWidth: 1, borderBottomColor: colors.border, elevation: 2,
    },
    headerTitle: { fontSize: scaleFont(18), fontWeight: '800', color: colors.text },
    closeBtn: {
        width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(9),
        backgroundColor: colors.surface2, justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: colors.border,
    },

    profileCard: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card,
        paddingHorizontal: scaleSize(20), paddingVertical: scaleSize(16),
        borderBottomWidth: 1, borderBottomColor: colors.border, gap: scaleSize(14),
    },
    profileAvatar: {
        width: scaleSize(isTablet ? 60 : 52), height: scaleSize(isTablet ? 60 : 52),
        borderRadius: scaleSize(isTablet ? 30 : 26),
        justifyContent: 'center', alignItems: 'center',
    },
    profileAvatarTxt: { color: '#fff', fontWeight: '800', fontSize: scaleFont(isTablet ? 24 : 20) },
    profileInfo: { flex: 1 },
    profileName: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text },
    profileEmail: { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(2) },
    rolePill: {
        alignSelf: 'flex-start', marginTop: scaleSize(6),
        borderRadius: scaleSize(20), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(3),
    },
    roleText: { fontSize: scaleFont(11), fontWeight: '600' },

    secLabel: {
        fontSize: scaleFont(11), fontWeight: '700', color: colors.textMuted,
        letterSpacing: 1, paddingTop: scaleSize(14), paddingBottom: scaleSize(5),
    },
    themeRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.card, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingVertical: scaleSize(12), paddingHorizontal: scaleSize(13),
        marginBottom: scaleSize(3), elevation: 1,
    },
    themeLeft: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), flex: 1 },
    menuItem: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: scaleSize(12),
        borderWidth: 1, borderColor: colors.border,
        paddingVertical: scaleSize(11), paddingHorizontal: scaleSize(13),
        marginBottom: scaleSize(3), elevation: 1,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 2 },
        }),
    },
    mIcon: {
        width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(9),
        justifyContent: 'center', alignItems: 'center', marginRight: scaleSize(12),
    },
    mLabel: { fontSize: scaleFont(14), color: colors.text, fontWeight: '500' },
    mSub: { fontSize: scaleFont(11), color: colors.textMuted, marginTop: scaleSize(1) },
    version: { textAlign: 'center', color: colors.textMuted, fontSize: scaleFont(11), paddingVertical: scaleSize(10) },
});

export default SettingScreen;