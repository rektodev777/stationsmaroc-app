import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../context/ThemeContext';

type Props = {
    title: string;
    subtitle?: string;
    onPress?: () => void;
};

export const ThemedCard: React.FC<Props> = ({ title, subtitle, onPress }) => {
    const { theme } = useTheme();

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.card,
                {
                    backgroundColor: theme.colors.card,
                    borderColor: theme.colors.border,
                    opacity: pressed ? 0.85 : 1,
                },
            ]}
        >
            <Text style={[styles.title, { color: theme.colors.primary }]}>{title}</Text>
            {subtitle && (
                <Text style={[styles.subtitle, { color: theme.colors.secondary }]}>{subtitle}</Text>
            )}
        </Pressable>
    );
};

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        borderWidth: 0.5,
        padding: 20,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
    },
    title: { fontSize: 17, fontWeight: '600', letterSpacing: -0.3 },
    subtitle: { fontSize: 14, marginTop: 4, lineHeight: 20 },
});