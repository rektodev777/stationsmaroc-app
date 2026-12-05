import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { scaleSize, scaleFont, useAppTheme } from '../theme/theme';

const PartnerBadge = ({ name }) => {
    const { colors } = useAppTheme();
    if (!name) return null;

    return (
        <View style={[styles.badge, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
            <Ionicons name="business-outline" size={scaleSize(11)} color={colors.primary} />
            <Text style={[styles.label, { color: colors.primary }]} numberOfLines={1}>{name}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    badge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleSize(4),
        maxWidth: '100%',
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: scaleSize(999),
        paddingHorizontal: scaleSize(8),
        paddingVertical: scaleSize(3),
        marginTop: scaleSize(4),
    },
    label: { flexShrink: 1, fontSize: scaleFont(10), fontWeight: '700' },
});

export default PartnerBadge;
