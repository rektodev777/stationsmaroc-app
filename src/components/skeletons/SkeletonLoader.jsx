import React, { useEffect, useState, useCallback } from 'react';
import { View, Animated, Dimensions, StyleSheet } from 'react-native';
import { useAppTheme, scaleSize } from '../../theme/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SkeletonLoader = () => {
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

    const Box = useCallback(({ w, h, radius = 8, style }) => (
        <Animated.View style={[{
            width: w, height: h,
            borderRadius: scaleSize(radius),
            backgroundColor: colors.border,
            opacity,
        }, style]} />
    ), [opacity, colors, scaleSize]);

    const cols = SCREEN_WIDTH >= 1024 ? 4 : SCREEN_WIDTH >= 768 ? 3 : 2;
    const gutter = scaleSize(16) * (cols + 1);
    const cardW = (SCREEN_WIDTH - gutter) / cols;

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>

            {/* Header skeleton */}
            <View style={[styles.headerSkel, { paddingHorizontal: scaleSize(20), paddingVertical: scaleSize(16) }]}>
                <View>
                    <Box w={scaleSize(80)} h={scaleSize(12)} style={{ marginBottom: scaleSize(8) }} />
                    <Box w={scaleSize(160)} h={scaleSize(20)} />
                </View>
                <Box w={scaleSize(40)} h={scaleSize(40)} radius={20} />
            </View>

            {/* Balance skeleton */}
            <View style={[styles.balanceSkel, { paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(16) }]}>
                {[1, 2].map(i => (
                    <Box key={i} w={(SCREEN_WIDTH - scaleSize(48)) / 2} h={scaleSize(90)} radius={12} />
                ))}
                <Box w={SCREEN_WIDTH - scaleSize(32)} h={scaleSize(70)} radius={12} style={{ marginTop: scaleSize(8) }} />
            </View>

            {/* Grid skeleton */}
            <View style={{ paddingHorizontal: scaleSize(16) }}>
                <Box w={scaleSize(100)} h={scaleSize(12)} style={{ marginBottom: scaleSize(12), marginTop: scaleSize(8) }} />
                <View style={styles.grid}>
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <Box
                            key={i}
                            w={cardW}
                            h={scaleSize(110)}
                            radius={16}
                            style={{ marginBottom: scaleSize(12) }}
                        />
                    ))}
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    headerSkel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    balanceSkel: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

export default SkeletonLoader;