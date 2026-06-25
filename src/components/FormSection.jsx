import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const FormSection = ({ title, icon, iconSet, children }) => {
    const { colors } = useAppTheme();
    const IconComponent = iconSet || Ionicons;
    const styles = makeStyles(colors);

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <View style={styles.iconBubble}>
                    <IconComponent name={icon} size={scaleSize(16)} color={colors.primary} />
                </View>
                <Text style={styles.title}>{title}</Text>
            </View>
            <View style={styles.body}>{children}</View>
        </View>
    );
};

const makeStyles = (colors) => StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: scaleSize(14),
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: scaleSize(16),
        overflow: 'hidden',
        elevation: 2,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scaleSize(16),
        paddingVertical: scaleSize(13),
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
        backgroundColor: colors.primarySoft,
        gap: scaleSize(10),
    },
    iconBubble: {
        width: scaleSize(30),
        height: scaleSize(30),
        borderRadius: scaleSize(9),
        backgroundColor: colors.card,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
    },
    title: {
        fontSize: scaleFont(11),
        fontWeight: '800',
        color: colors.primary,
        letterSpacing: 1.1,
        flex: 1,
    },
    body: { padding: scaleSize(16) },
});

export default FormSection;