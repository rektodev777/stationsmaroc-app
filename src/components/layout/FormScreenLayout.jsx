import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../Header';
import FormSkeleton from '../FormSkeleton';
import { useAppTheme, scaleSize } from '../../theme/theme';

const FormScreenLayout = ({
    title,
    headerProps,
    children,
    footer,
    overlays,
    loading = false,
    contentContainerStyle,
    scrollProps,
}) => {
    const { colors } = useAppTheme();

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Header title={title} showBackButton {...headerProps} />
            {loading ? (
                <FormSkeleton />
            ) : (
                <KeyboardAvoidingView style={styles.content} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={[{ padding: scaleSize(16), paddingBottom: scaleSize(24) }, contentContainerStyle]}
                        {...scrollProps}
                    >
                        {children}
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
            {!loading ? footer : null}
            {!loading ? overlays : null}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { flex: 1 },
});

export default FormScreenLayout;
