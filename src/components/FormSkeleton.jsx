import React from 'react';
import { View } from 'react-native';
import { useAppTheme, scaleSize } from '../theme/theme';
import SkeletonBlock from './skeletons/SkeletonBlock';
import useSkeletonPulse from './skeletons/useSkeletonPulse';

const FormSkeleton = () => {
    const { colors } = useAppTheme();
    const opacity = useSkeletonPulse();

    const Box = ({ w, h, radius = 8, style }) => (
        <SkeletonBlock width={w} height={h} radius={radius} opacity={opacity} style={style} />
    );

    const PAD = scaleSize(16);

    return (
        <View style={{ flex: 1, backgroundColor: colors.background, padding: PAD }}>
            <Box w={scaleSize(120)} h={scaleSize(14)} radius={6} />
            <Box w="100%" h={scaleSize(46)} radius={10} style={{ marginTop: scaleSize(8), marginBottom: scaleSize(20) }} />

            <Box w={scaleSize(100)} h={scaleSize(14)} radius={6} />
            <Box w="100%" h={scaleSize(46)} radius={10} style={{ marginTop: scaleSize(8), marginBottom: scaleSize(20) }} />

            <Box w={scaleSize(80)} h={scaleSize(14)} radius={6} />
            <Box w="100%" h={scaleSize(46)} radius={10} style={{ marginTop: scaleSize(8), marginBottom: scaleSize(20) }} />

            <Box w={scaleSize(140)} h={scaleSize(14)} radius={6} />
            <Box w="100%" h={scaleSize(120)} radius={10} style={{ marginTop: scaleSize(8), marginBottom: scaleSize(28) }} />

            <Box w="100%" h={scaleSize(50)} radius={12} />
        </View>
    );
};

export default FormSkeleton;
