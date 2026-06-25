import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

type HeaderProps = {
    title: string;
    showBackButton?: boolean;
    rightComponent?: React.ReactNode;
};

const Header = ({ title, showBackButton = true, rightComponent = null }: HeaderProps) => {
    const { colors, isTablet } = useAppTheme();
    const navigation = useNavigation<any>();

    const handleBack = () => {
        if (navigation.canGoBack()) navigation.goBack();
    };

    const s = makeStyles(colors, isTablet);

    return (
        <View style={s.wrapper}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />
            <LinearGradient
                colors={[colors.card, colors.cardElevated]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.row}
            >
                {showBackButton ? (
                    <TouchableOpacity onPress={handleBack} style={s.iconBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                        <Ionicons name="chevron-back" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                ) : <View style={s.iconSpacer} />}

                <Text style={s.title} numberOfLines={1}>{title}</Text>

                {rightComponent ? rightComponent : (
                    <TouchableOpacity style={s.iconBtn} onPress={() => navigation.navigate('Settings')} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                        <Ionicons name="menu-outline" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                )}
            </LinearGradient>
        </View>
    );
};

const makeStyles = (colors: any, isTablet: boolean) => StyleSheet.create({
    wrapper: {
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        elevation: 4,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: scaleSize(isTablet ? 24 : 20),
        paddingTop: scaleSize(12),
        paddingBottom: scaleSize(13),
    },
    title: {
        fontSize: scaleFont(17),
        fontWeight: '800',
        color: colors.text,
        flex: 1,
        textAlign: 'center',
        marginHorizontal: scaleSize(10),
        letterSpacing: 0.1,
    },
    iconSpacer: {
        width: scaleSize(36),
        height: scaleSize(36),
    },
    iconBtn: {
        width: scaleSize(36),
        height: scaleSize(36),
        borderRadius: scaleSize(10),
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.surface2,
        borderWidth: 1,
        borderColor: colors.borderStrong,
    },
});

export default Header;