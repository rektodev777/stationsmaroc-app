import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import SkeletonBlock from './SkeletonBlock';
import useSkeletonPulse from './useSkeletonPulse';

const StatisticsSkeleton = () => {
    const { colors } = useAppTheme();
    const opacity = useSkeletonPulse();
    const s = makeStyles(colors, scaleSize);

    return (
        <View style={s.container}>
            {/* Summary cards skeleton */}
            <View style={s.summarySection}>
                <View style={s.summaryHeading}>
                    <View>
                        <SkeletonBlock opacity={opacity} width={scaleSize(78)} height={scaleSize(10)} radius={4} />
                        <SkeletonBlock opacity={opacity} width={scaleSize(142)} height={scaleSize(17)} radius={4} style={{ marginTop: scaleSize(6) }} />
                    </View>
                    <SkeletonBlock opacity={opacity} width={scaleSize(38)} height={scaleSize(38)} radius={11} />
                </View>
                <View style={s.summaryBar}>
                {[1, 2, 3].map((_, i) => (
                    <View key={i} style={s.summaryItem}>
                        <SkeletonBlock opacity={opacity} width={scaleSize(28)} height={scaleSize(28)} radius={9} />
                        <SkeletonBlock opacity={opacity} width="84%" height={scaleSize(15)} radius={4} style={{ marginTop: scaleSize(8) }} />
                        <SkeletonBlock opacity={opacity} width="60%" height={scaleSize(11)} radius={4} style={{ marginTop: scaleSize(5) }} />
                    </View>
                ))}
                </View>
            </View>

            {/* Tabs Skeleton */}
            <View style={s.tabRow}>
                {[1, 2, 3, 4].map((_, i) => (
                    <SkeletonBlock key={i} opacity={opacity} width={scaleSize(80)} height={scaleSize(34)} radius={10} />
                ))}
            </View>

            {/* Stats Cards Skeleton */}
            <View style={s.statsRow}>
                {[1, 2].map((_, i) => (
                    <View key={i} style={s.miniCard}>
                        <SkeletonBlock opacity={opacity} width={scaleSize(36)} height={scaleSize(36)} radius={10} />
                        <View style={s.miniBody}>
                            <SkeletonBlock opacity={opacity} width="80%" height={scaleSize(16)} radius={4} />
                            <SkeletonBlock opacity={opacity} width="50%" height={scaleSize(16)} radius={4} style={{ marginTop: scaleSize(4) }} />
                        </View>
                    </View>
                ))}
            </View>

            {/* Chart Skeleton */}
            <View style={s.chartCard}>
                <SkeletonBlock opacity={opacity} width="50%" height={scaleSize(16)} radius={4} style={{ marginBottom: scaleSize(16) }} />
                <SkeletonBlock opacity={opacity} width="100%" height={scaleSize(200)} radius={10} />
            </View>

            <View style={s.chartCard}>
                <SkeletonBlock opacity={opacity} width="50%" height={scaleSize(16)} radius={4} style={{ marginBottom: scaleSize(16) }} />
                <SkeletonBlock opacity={opacity} width="100%" height={scaleSize(200)} radius={10} />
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
        gap: scaleSize(9),
    },
    summaryItem: {
        flex: 1,
        minHeight: scaleSize(112),
        backgroundColor: colors.card,
        borderRadius: scaleSize(14),
        borderWidth: 1,
        borderColor: colors.border,
        padding: scaleSize(10),
    },
    summarySection: { paddingHorizontal: scaleSize(16), paddingTop: scaleSize(16), paddingBottom: scaleSize(8) },
    summaryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleSize(11) },
    tabRow: {
        flexDirection: 'row',
        paddingHorizontal: scaleSize(16),
        paddingVertical: scaleSize(10),
        gap: scaleSize(8),
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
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
});

export default StatisticsSkeleton;
