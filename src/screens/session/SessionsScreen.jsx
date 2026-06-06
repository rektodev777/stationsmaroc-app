import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Alert, StyleSheet,  } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getSessions, terminateSession } from '../../services/sessionService';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import Header from '../../components/Header';

const formatDate = (d) => {
    if (!d) return '';
    const date = new Date(d);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const mins = date.getMinutes().toString().padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${mins}`;
};

const SessionsScreen = () => {
    const navigation = useNavigation();
    const { colors, isTablet } = useAppTheme();
    const { hasPermission } = useAuth();

    const [sessions,  setSessions]  = useState([]);
    const [loading,   setLoading]   = useState(true);
    const [refreshing,setRefreshing]= useState(false);

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const data = await getSessions();
            setSessions(Array.isArray(data) ? data : []);
        } catch (e) {
            Alert.alert('Erreur', e.message || 'Impossible de charger les sessions');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

    const handleTerminate = (session) => {
        Alert.alert(
            'Terminer la session',
            `Voulez-vous terminer la session de "${session.user?.name || session.user_name || 'Inconnu'}" ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Terminer', style: 'destructive',
                    onPress: async () => {
                        try {
                            await terminateSession(session.id);
                            fetchData();
                        } catch (e) {
                            Alert.alert('Erreur', e.message || 'Échec de la terminaison');
                        }
                    },
                },
            ]
        );
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    const renderItem = ({ item }) => {
        const userName = item.user?.name || item.user_name || 'Utilisateur inconnu';
        const userEmail = item.user?.email || item.user_email || '';
        const lastActivity = item.last_activity_at || item.last_activity || item.created_at;
        const ipAddress = item.ip_address || '—';
        const device = item.device_info || item.user_agent || item.device || '—';

        return (
            <View style={s.card}>
                <View style={s.cardHeader}>
                    <View style={[s.avatar, { backgroundColor: colors.primary + '18' }]}>
                        <Text style={[s.avatarLetter, { color: colors.primary }]}>
                            {userName.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={s.userName} numberOfLines={1}>{userName}</Text>
                        {userEmail ? (
                            <Text style={s.userEmail} numberOfLines={1}>{userEmail}</Text>
                        ) : null}
                    </View>
                    <TouchableOpacity
                        style={[s.terminateBtn, { backgroundColor: colors.danger + '12' }]}
                        onPress={() => handleTerminate(item)}
                    >
                        <Ionicons name="close-circle-outline" size={scaleSize(18)} color={colors.danger} />
                    </TouchableOpacity>
                </View>

                <View style={s.detailRow}>
                    <View style={s.detailItem}>
                        <Ionicons name="calendar-outline" size={scaleSize(13)} color={colors.textMuted} />
                        <Text style={s.detailText}>{formatDate(lastActivity)}</Text>
                    </View>
                    <View style={s.detailItem}>
                        <Ionicons name="globe-outline" size={scaleSize(13)} color={colors.textMuted} />
                        <Text style={s.detailText} numberOfLines={1}>{ipAddress}</Text>
                    </View>
                </View>

                {device !== '—' && (
                    <View style={s.detailItem}>
                        <Ionicons name="hardware-chip-outline" size={scaleSize(13)} color={colors.textMuted} />
                        <Text style={s.detailText} numberOfLines={1}>{device}</Text>
                    </View>
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={s.container}>
            <Header title="Sessions actives" showBackButton />

            <View style={s.statsBar}>
                <View style={s.statItem}>
                    <Text style={[s.statNum, { color: colors.primary }]}>{sessions.length}</Text>
                    <Text style={s.statLabel}>Sessions actives</Text>
                </View>
            </View>

            {loading ? (
                <View style={s.loader}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={sessions}
                    keyExtractor={item => item.id?.toString()}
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
                                <MaterialCommunityIcons name="devices-off" size={scaleSize(36)} color={colors.primary} />
                            </View>
                            <Text style={s.emptyTitle}>Aucune session active</Text>
                            <Text style={s.emptySub}>Toutes les sessions sont terminées</Text>
                        </View>
                    )}
                    contentContainerStyle={[
                        { paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12), paddingBottom: scaleSize(40) },
                        sessions.length === 0 && { flexGrow: 1 },
                    ]}
                />
            )}
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    container:   { flex: 1, backgroundColor: colors.background },
    statsBar: {
        flexDirection: 'row', backgroundColor: colors.card,
        borderBottomWidth: 1, borderBottomColor: colors.border,
        paddingVertical: scaleSize(12),
    },
    statItem:    { flex: 1, alignItems: 'center' },
    statNum:     { fontSize: scaleFont(20), fontWeight: '800' },
    statLabel:   { fontSize: scaleFont(11), color: colors.textMuted, marginTop: scaleSize(2) },
    loader:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
        backgroundColor: colors.card, borderRadius: scaleSize(16),
        padding: scaleSize(14), marginBottom: scaleSize(10),
        borderWidth: 1, borderColor: colors.border,
        elevation: 2, shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 6,
    },
    cardHeader: {
        flexDirection: 'row', alignItems: 'center',
        marginBottom: scaleSize(10),
    },
    avatar: {
        width: scaleSize(40), height: scaleSize(40),
        borderRadius: scaleSize(12), justifyContent: 'center',
        alignItems: 'center', marginRight: scaleSize(10),
    },
    avatarLetter: { fontSize: scaleFont(18), fontWeight: '800' },
    userName:   { fontSize: scaleFont(15), fontWeight: '700', color: colors.text },
    userEmail:  { fontSize: scaleFont(12), color: colors.textMuted, marginTop: scaleSize(2) },
    terminateBtn: {
        width: scaleSize(36), height: scaleSize(36),
        borderRadius: scaleSize(10), justifyContent: 'center',
        alignItems: 'center',
    },
    detailRow: {
        flexDirection: 'row', gap: scaleSize(12),
        marginBottom: scaleSize(6),
    },
    detailItem: {
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(5),
        marginBottom: scaleSize(4),
    },
    detailText:  { fontSize: scaleFont(12), color: colors.textMuted, flex: 1 },
    empty: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
        paddingTop: scaleSize(60),
    },
    emptyIcon: {
        width: scaleSize(80), height: scaleSize(80), borderRadius: scaleSize(40),
        justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(16),
    },
    emptyTitle:  { fontSize: scaleFont(18), fontWeight: '700', color: colors.text },
    emptySub:    { fontSize: scaleFont(13), color: colors.textMuted, marginTop: scaleSize(6) },
});

export default SessionsScreen;
