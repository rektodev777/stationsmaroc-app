import React from 'react';
import { View, Text } from 'react-native';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const FormLabel = ({ label, error }) => {
    const { colors } = useAppTheme();

    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleSize(6) }}>
            <Text style={{ fontSize: scaleFont(12), fontWeight: '600', color: error ? colors.danger : colors.textSecondary }}>
                {label}
            </Text>
            {error ? <Text style={{ fontSize: scaleFont(11), color: colors.danger, marginLeft: 6 }}>{error}</Text> : null}
        </View>
    );
};

export default FormLabel;
