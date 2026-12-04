import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const FormSection = ({ title, icon, iconSet, children }) => {
    const { colors } = useAppTheme();
    const styles = makeStyles(colors);
    const displayTitle = typeof title === 'string' && title === title.toLocaleUpperCase('fr-FR')
        ? title.charAt(0) + title.slice(1).toLocaleLowerCase('fr-FR')
        : title;

    return (
        <View style={styles.card}>
            <Text style={styles.title}>{displayTitle}</Text>
            <View style={styles.body}>{children}</View>
        </View>
    );
};

const makeStyles = (colors) => StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: scaleSize(12),
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: scaleSize(12),
        elevation: 0,
    },
    title: {
        fontSize: scaleFont(16),
        fontWeight: '600',
        color: colors.text,
        paddingHorizontal: scaleSize(14),
        paddingTop: scaleSize(14),
    },
    body: { padding: scaleSize(14) },
});

export default FormSection;
