import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/theme';

const FloatingActionButton = ({ onPress, icon = 'add', size, visible = true, color }) => {
    const { colors } = useAppTheme();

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
                    bottom: 24,
                    right: 20,
                    elevation: 6,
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
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        zIndex: 100,
    },
});

export default FloatingActionButton;
