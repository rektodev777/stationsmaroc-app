import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const StatisticsSkeleton = () => {
    const { colors } = useAppTheme();
    const s = makeStyles(colors, scaleSize);

    return (
        <View style={s.container}>
            {/* Summary Bar Skeleton */}
            <View style={s.summaryBar}>
                {[1, 2, 3].map((_, i) => (
                    <View key={i} style={s.summaryItem}>
                        <View style={s.skeletonText} />
                        <View style={[s.skeletonText, { width: '60%', marginTop: scaleSize(4) }]} />
                    </View>
                ))}
            </View>

            {/* Tabs Skeleton */}
            <View style={s.tabRow}>
                {[1, 2, 3, 4].map((_, i) => (
                    <View key={i} style={s.tab} />
                ))}
            </View>

            {/* Stats Cards Skeleton */}
            <View style={s.statsRow}>
                {[1, 2].map((_, i) => (
                    <View key={i} style={s.miniCard}>
                        <View style={s.miniIcon} />
                        <View style={s.miniBody}>
                            <View style={[s.skeletonText, { width: '80%' }]} />
                            <View style={[s.skeletonText, { width: '50%', marginTop: scaleSize(4) }]} />
                        </View>
                    </View>
                ))}
            </View>

            {/* Chart Skeleton */}
            <View style={s.chartCard}>
                <View style={[s.skeletonText, { width: '50%', marginBottom: scaleSize(16) }]} />
                <View style={s.chartPlaceholder} />
            </View>

            <View style={s.chartCard}>
                <View style={[s.skeletonText, { width: '50%', marginBottom: scaleSize(16) }]} />
                <View style={s.chartPlaceholder} />
            </View>
        </View>
    );
};

const makeStyles = (colors, scaleSize) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingBottom: scaleSize(40),
    },
    summaryBar: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingVertical: scaleSize(12),
    },
    summaryItem: {
        flex: 1,
        alignItems: 'center',
    },
    skeletonText: {
        height: scaleSize(16),
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(4),
        width: '70%',
    },
    tabRow: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        paddingHorizontal: scaleSize(16),
        paddingVertical: scaleSize(10),
        gap: scaleSize(8),
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tab: {
        height: scaleSize(34),
        width: scaleSize(80),
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(10),
    },
    statsRow: {
        flexDirection: 'row',
        paddingHorizontal: scaleSize(16),
        gap: scaleSize(10),
        marginVertical: scaleSize(16),
    },
    miniCard: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        borderWidth: 1,
        borderColor: colors.border,
        padding: scaleSize(12),
        gap: scaleSize(10),
    },
    miniIcon: {
        width: scaleSize(36),
        height: scaleSize(36),
        borderRadius: scaleSize(10),
        backgroundColor: colors.surface2,
    },
    miniBody: {
        flex: 1,
    },
    chartCard: {
        backgroundColor: colors.card,
        borderRadius: scaleSize(14),
        borderWidth: 1,
        borderColor: colors.border,
        padding: scaleSize(16),
        marginHorizontal: scaleSize(16),
        marginBottom: scaleSize(16),
    },
    chartPlaceholder: {
        height: scaleSize(200),
        backgroundColor: colors.surface2,
        borderRadius: scaleSize(10),
    },
});

export default StatisticsSkeleton;