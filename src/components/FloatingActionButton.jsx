import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/theme';

const FloatingActionButton = ({ onPress, icon = 'add', size, visible = true, color, accessibilityLabel = 'Ajouter' }) => {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();
    const entrance = useRef(new Animated.Value(0)).current;
    const pressScale = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (visible) {
            entrance.setValue(0);
            Animated.spring(entrance, {
                toValue: 1,
                friction: 7,
                tension: 70,
                useNativeDriver: true,
            }).start();
        }
    }, [visible, entrance]);

    if (!visible) return null;

    const fabSize = size || 52;
    const iconSize = fabSize * 0.5;

    const animatedStyle = {
        opacity: entrance,
        transform: [
            {
                scale: Animated.multiply(
                    pressScale,
                    entrance.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] })
                ),
            },
        ],
    };

    const handlePressIn = () => {
        Animated.spring(pressScale, {
            toValue: 0.94,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(pressScale, {
            toValue: 1,
            friction: 5,
            tension: 90,
            useNativeDriver: true,
        }).start();
    };

    return (
        <Animated.View
            style={[
                styles.animatedWrap,
                animatedStyle,
                {
                    bottom: Math.max(insets.bottom, 18) + 10,
                    right: 22,
                },
            ]}
        >
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                style={[
                    styles.fab,
                    {
                        width: fabSize,
                        height: fabSize,
                        borderRadius: Math.min(16, fabSize / 2),
                        backgroundColor: color || colors.primary,
                        elevation: 4,
                        shadowColor: color || colors.primary,
                    },
                ]}
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                activeOpacity={0.9}
            >
                <Ionicons name={icon} size={iconSize} color="#fff" />
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    animatedWrap: {
        position: 'absolute',
        zIndex: 100,
    },
    fab: {
        justifyContent: 'center',
        alignItems: 'center',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.18,
        shadowRadius: 4,
        zIndex: 100,
    },
});

export default FloatingActionButton;
