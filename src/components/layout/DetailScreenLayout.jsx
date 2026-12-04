import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../Header';
import { useAppTheme, scaleSize } from '../../theme/theme';

const DetailScreenLayout = ({ title, headerProps, children, contentContainerStyle, footer, overlays }) => {
    const { colors } = useAppTheme();

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Header title={title} showBackButton {...headerProps} />
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[{ padding: scaleSize(16), paddingBottom: scaleSize(28) }, contentContainerStyle]}
            >
                {children}
            </ScrollView>
            {footer}
            {overlays}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({ container: { flex: 1 } });

export default DetailScreenLayout;
