import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const ReadOnlyField = ({ icon, value, color, multiline, children }) => {
    const { colors } = useAppTheme();

    return (
        <View style={{
            minHeight: multiline ? scaleSize(80) : scaleSize(48),
            flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center',
            backgroundColor: colors.surface2,
            borderRadius: scaleSize(10), borderWidth: 1, borderColor: colors.border,
            paddingHorizontal: scaleSize(12), paddingVertical: multiline ? scaleSize(10) : 0,
            marginBottom: scaleSize(12),
        }}>
            {icon && (
                <View style={{
                    alignSelf: multiline ? 'flex-start' : 'center',
                    paddingTop: multiline ? scaleSize(3) : 0,
                    marginRight: scaleSize(8),
                    justifyContent: 'center', alignItems: 'center',
                }}>
                    <Ionicons name={icon} size={scaleSize(17)} color={color || colors.primary} />
                </View>
            )}
            {children ? children : (
                <Text style={{
                    flex: 1, fontSize: scaleFont(14),
                    paddingVertical: multiline ? scaleSize(2) : 0,
                    color: colors.text,
                    ...(multiline ? { minHeight: scaleSize(80), textAlignVertical: 'top' } : {}),
                }} numberOfLines={multiline ? undefined : 1}>
                    {value || '-'}
                </Text>
            )}
        </View>
    );
};

export default ReadOnlyField;
