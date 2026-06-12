import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const ReadOnlyField = ({ icon, value, color, multiline, children }) => {
    const { colors } = useAppTheme();

    return (
        <View style={{
            flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center',
            backgroundColor: colors.surface2,
            borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border,
            overflow: 'hidden', marginBottom: scaleSize(14),
        }}>
            {icon && (
                <View style={{
                    width: scaleSize(46),
                    alignSelf: multiline ? 'flex-start' : 'center',
                    paddingTop: multiline ? scaleSize(14) : 0,
                    height: multiline ? undefined : scaleSize(50),
                    justifyContent: 'center', alignItems: 'center',
                    borderRightWidth: 1, borderRightColor: colors.border,
                    backgroundColor: colors.primarySoft,
                }}>
                    <Ionicons name={icon} size={scaleSize(17)} color={color || colors.primary} />
                </View>
            )}
            {children ? children : (
                <Text style={{
                    flex: 1, fontSize: scaleFont(14),
                    paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14),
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
