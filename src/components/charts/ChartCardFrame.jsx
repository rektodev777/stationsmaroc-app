import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';

const ChartCardFrame = ({ title, icon = 'analytics-outline', marginHorizontal, width, children }) => {
    const { colors, isDarkMode } = useAppTheme();

    return (
        <View style={[
            styles.card,
            {
                backgroundColor: colors.card,
                borderColor: colors.border,
                marginHorizontal,
                width,
                shadowColor: colors.shadow,
                shadowOpacity: isDarkMode ? 0 : 0.045,
                elevation: isDarkMode ? 0 : 1,
            },
        ]}>
            {!!title && (
                <View style={styles.header}>
                    <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
                        <Ionicons name={icon} size={scaleSize(17)} color={colors.primary} />
                    </View>
                    <Text style={[styles.title, { color: colors.text, fontSize: scaleFont(15) }]} numberOfLines={2}>
                        {title}
                    </Text>
                </View>
            )}
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        marginBottom: scaleSize(16),
        borderRadius: scaleSize(16),
        borderWidth: 1,
        padding: scaleSize(14),
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 8,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), marginBottom: scaleSize(12), minHeight: scaleSize(34) },
    iconWrap: { width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(10), alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, fontWeight: '700', lineHeight: scaleFont(20) },
});

export default ChartCardFrame;
