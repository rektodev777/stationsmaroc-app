import React from 'react';
import { View, Text, TouchableOpacity, Dimensions, Platform, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const StatCard = React.memo(({ title, value, color, iconName, onPress }) => {
    const { scaleSize, scaleFont } = useAppTheme();

    const cols = SCREEN_WIDTH >= 1024 ? 4 : SCREEN_WIDTH >= 768 ? 3 : 2;
    const gutter = scaleSize(16) * (cols + 1);
    const cardWidth = (SCREEN_WIDTH - gutter) / cols;

    return (
        <TouchableOpacity
            style={[styles.card, {
                backgroundColor: color,
                width: cardWidth,
                borderRadius: scaleSize(16),
                padding: scaleSize(16),
                marginBottom: scaleSize(12),
            }]}
            onPress={onPress}
            activeOpacity={0.85}
        >
            <View style={[styles.iconWrap, { width: scaleSize(44), height: scaleSize(44), borderRadius: scaleSize(12) }]}>
                <MaterialCommunityIcons name={iconName} size={scaleSize(24)} color={color} />
            </View>
            <Text style={[styles.value, { fontSize: scaleFont(26), marginTop: scaleSize(10) }]}>{value}</Text>
            <Text style={[styles.title, { fontSize: scaleFont(12) }]}>{title}</Text>
        </TouchableOpacity>
    );
});

const styles = StyleSheet.create({
    card: {
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
            android: { elevation: 5 },
        }),
    },
    iconWrap: {
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    value: { color: '#fff', fontWeight: '800' },
    title: { color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginTop: 2, fontWeight: '500' },
});

export default StatCard;