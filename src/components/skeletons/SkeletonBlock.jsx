import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useAppTheme, scaleSize } from '../../theme/theme';

const SkeletonBlock = ({ opacity, width, height, radius = 8, style }) => {
    const { colors } = useAppTheme();

    return (
        <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
                {
                    width,
                    height,
                    borderRadius: scaleSize(radius),
                    backgroundColor: colors.skeletonBase,
                    overflow: 'hidden',
                },
                style,
            ]}
        >
            <Animated.View
                style={{
                    ...StyleSheet.absoluteFillObject,
                    borderRadius: scaleSize(radius),
                    backgroundColor: colors.skeletonHighlight,
                    opacity: opacity.interpolate({ inputRange: [0.58, 0.9], outputRange: [0.12, 0.42] }),
                }}
            />
        </View>
    );
};

export default React.memo(SkeletonBlock);
