import React, { useEffect, useState } from 'react';
import { View, Animated } from 'react-native';
import { useAppTheme, scaleSize } from '../theme/theme';

const FormSkeleton = () => {
    const { colors } = useAppTheme();
    const [opacity] = useState(new Animated.Value(0.4));

    useEffect(() => {
        const anim = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 0.4, duration: 750, useNativeDriver: true }),
            ])
        );
        anim.start();
        return () => anim.stop();
    }, [opacity]);

    const Box = ({ w, h, radius = 8, style }) => (
        <Animated.View style={[{ width: w, height: h, borderRadius: radius, backgroundColor: colors.border, opacity }, style]} />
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
