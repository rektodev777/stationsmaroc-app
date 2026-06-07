import React, { useEffect, useState } from 'react';
import { View, Animated } from 'react-native';
import { useAppTheme, scaleSize } from '../theme/theme';

const ListSkeleton = ({ rows = 6 }) => {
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

    const Box = ({ w, h, radius = 8 }) => (
        <Animated.View style={{ width: w, height: h, borderRadius: scaleSize(radius), backgroundColor: colors.border, opacity }} />
    );

    const Row = () => (
        <View style={{
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.card,
            marginHorizontal: scaleSize(16),
            marginBottom: scaleSize(10),
            padding: scaleSize(14),
            borderRadius: scaleSize(14),
            borderWidth: 1, borderColor: colors.border,
        }}>
            <Box w={scaleSize(40)} h={scaleSize(40)} radius={10} />
            <View style={{ flex: 1, marginLeft: scaleSize(12), gap: scaleSize(6) }}>
                <Box w="60%" h={scaleSize(14)} radius={6} />
                <Box w="35%" h={scaleSize(11)} radius={6} />
            </View>
            <Box w={scaleSize(18)} h={scaleSize(18)} radius={9} />
        </View>
    );

    return (
        <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: scaleSize(12) }}>
            {Array.from({ length: rows }).map((_, i) => <Row key={i} />)}
        </View>
    );
};

export default ListSkeleton;
