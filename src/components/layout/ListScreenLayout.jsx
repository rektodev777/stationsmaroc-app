import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../Header';
import { useAppTheme } from '../../theme/theme';

const ListScreenLayout = ({ title, headerProps, children, style }) => {
    const { colors } = useAppTheme();

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }, style]}>
            <Header title={title} showBackButton {...headerProps} />
            {children}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
});

export default ListScreenLayout;
