import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const FormSection = ({ title, icon, iconSet, children }) => {
    const { colors } = useAppTheme();
    const IconComponent = iconSet || Ionicons;

    return (
        <View style={{
            backgroundColor: colors.card, borderRadius: scaleSize(16),
            borderWidth: 1, borderColor: colors.border,
            marginBottom: scaleSize(14), overflow: 'hidden',
            elevation: 1, shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4,
        }}>
            <View style={{
                flexDirection: 'row', alignItems: 'center',
                paddingHorizontal: scaleSize(16), paddingVertical: scaleSize(12),
                borderBottomWidth: 1, borderBottomColor: colors.border,
                backgroundColor: colors.primary + '08', gap: scaleSize(8),
            }}>
                <IconComponent name={icon} size={scaleSize(16)} color={colors.primary} />
                <Text style={{ fontSize: scaleFont(11), fontWeight: '700', color: colors.primary, letterSpacing: 1 }}>
                    {title}
                </Text>
            </View>
            <View style={{ padding: scaleSize(16) }}>{children}</View>
        </View>
    );
};

export default FormSection;
