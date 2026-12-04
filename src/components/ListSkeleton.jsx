import React from 'react';
import { View } from 'react-native';
import { useAppTheme, scaleSize } from '../theme/theme';
import SkeletonBlock from './skeletons/SkeletonBlock';
import useSkeletonPulse from './skeletons/useSkeletonPulse';

const ListSkeleton = ({ rows = 6 }) => {
    const { colors } = useAppTheme();
    const opacity = useSkeletonPulse();

    const Box = ({ w, h, radius = 8 }) => (
        <SkeletonBlock width={w} height={h} radius={radius} opacity={opacity} />
    );

    const Row = ({ index }) => (
        <View style={{
            minHeight: scaleSize(56),
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: scaleSize(12),
            paddingVertical: scaleSize(8),
            borderBottomWidth: index < rows - 1 ? 1 : 0,
            borderBottomColor: colors.divider,
        }}>
            <Box w={scaleSize(40)} h={scaleSize(40)} radius={12} />
            <View style={{ flex: 1, marginLeft: scaleSize(12), gap: scaleSize(6) }}>
                <Box w="60%" h={scaleSize(14)} radius={6} />
                <Box w="35%" h={scaleSize(11)} radius={6} />
            </View>
            <Box w={scaleSize(18)} h={scaleSize(18)} radius={9} />
        </View>
    );

    return (
        <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: scaleSize(12) }}>
            <View style={{
                marginHorizontal: scaleSize(16),
                backgroundColor: colors.card,
                borderRadius: scaleSize(12),
                borderWidth: 1,
                borderColor: colors.border,
                overflow: 'hidden',
            }}>
                {Array.from({ length: rows }).map((_, i) => <Row key={i} index={i} />)}
            </View>
        </View>
    );
};

export default ListSkeleton;
