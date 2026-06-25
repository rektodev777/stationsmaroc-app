import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/theme';

const FloatingActionButton = ({ onPress, icon = 'add', size, visible = true, color }) => {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();

    if (!visible) return null;

    const fabSize = size || 56;
    const iconSize = fabSize * 0.5;

    return (
        <TouchableOpacity
            style={[
                styles.fab,
                {
                    width: fabSize,
                    height: fabSize,
                    borderRadius: fabSize / 2,
                    backgroundColor: color || colors.primary,
                    bottom: Math.max(insets.bottom, 18) + 10,
                    right: 22,
                    elevation: 10,
                    shadowColor: color || colors.primary,
                },
            ]}
            onPress={onPress}
            activeOpacity={0.85}
        >
            <Ionicons name={icon} size={iconSize} color="#fff" />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    fab: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        zIndex: 100,
    },
});

export default FloatingActionButton;
