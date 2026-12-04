import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme, scaleSize } from '../theme/theme';

const FormFooter = ({ children, style }) => {
    const { colors } = useAppTheme();

    return (
        <View style={[styles.footer, {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingHorizontal: scaleSize(16),
            paddingTop: scaleSize(10),
            paddingBottom: scaleSize(10),
        }, style]}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    footer: {
        borderTopWidth: StyleSheet.hairlineWidth,
    },
});

export default FormFooter;
