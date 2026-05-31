import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../theme/theme';

const Header = ({ title, showBackButton = true, showMenuButton = false, backDestination = null, rightComponent = null }) => {
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();
    const navigation = useNavigation();

    const handleBack = () => {
        if (backDestination) navigation.navigate(backDestination);
        else if (navigation.canGoBack()) navigation.goBack();
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    return (
        <View style={s.wrapper}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />
            <View style={s.row}>
                {showBackButton ? (
                    <TouchableOpacity onPress={handleBack} style={s.iconBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                        <Ionicons name="chevron-back" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                ) : <></>}

                {/* {showBackButton ? (
                    <TouchableOpacity onPress={handleBack} style={s.iconBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                        <Ionicons name="chevron-back" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                ) : <View style={s.iconBtn} />} */}

                <View style={s.center}>
                    <Text style={s.title} numberOfLines={1}>{title}</Text>
                </View>


                <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.iconBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                    <Ionicons name="menu-outline" size={24} color={colors.text} />
                </TouchableOpacity>

                {/* {rightComponent ? rightComponent
                    : showMenuButton ? (
                        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.iconBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                            <Ionicons name="menu-outline" size={24} color={colors.text} />
                        </TouchableOpacity>
                    ) : <View style={s.iconBtn} />} */}
            </View>
        </View>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    wrapper: {
        backgroundColor: colors.card,
        borderBottomWidth: 1, borderBottomColor: colors.border,
        elevation: 2, shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3,
    },
    row: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: scaleSize(isTablet ? 20 : 12),
        paddingTop: Platform.OS === 'ios' ? scaleSize(8) : (StatusBar.currentHeight || 0) + scaleSize(8),
        paddingBottom: scaleSize(12),
    },
    center: { flex: 1, alignItems: 'center', paddingHorizontal: scaleSize(4) },
    title: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
    iconBtn: {
        width: scaleSize(36), height: scaleSize(36), borderRadius: scaleSize(10),
        justifyContent: 'center', alignItems: 'center',
        backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
    },
});

export default Header;