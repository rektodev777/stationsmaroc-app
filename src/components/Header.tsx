import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const Header = ({ title, showBackButton = true, rightComponent = null }) => {
    const { colors, isTablet } = useAppTheme();
    const navigation = useNavigation();

    const handleBack = () => {
        if (navigation.canGoBack()) navigation.goBack();
    };

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    return (
        <View style={s.wrapper}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />
            <View style={s.row}>
                {showBackButton && (
                    <TouchableOpacity onPress={handleBack} style={s.iconBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                        <Ionicons name="chevron-back" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                )}

                <Text style={[s.title, showBackButton ? null : s.titleLeft]} numberOfLines={1}>{title}</Text>

                {rightComponent ? rightComponent : (
                    <TouchableOpacity style={s.iconBtn} onPress={() => navigation.navigate('Settings')} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                        <Ionicons name="menu-outline" size={scaleSize(20)} color={colors.text} />
                    </TouchableOpacity>
                )}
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
        paddingHorizontal: scaleSize(20),
        paddingTop: scaleSize(12),
        paddingBottom: scaleSize(12),
    },
    title: { fontSize: scaleFont(18), fontWeight: '800', color: colors.text, flex: 1, textAlign: 'center', marginHorizontal: scaleSize(8) },
    titleLeft: { textAlign: 'left', marginLeft: 0 },
    iconBtn: {
        width: scaleSize(34), height: scaleSize(34), borderRadius: scaleSize(9),
        justifyContent: 'center', alignItems: 'center',
        backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
    },
});

export default Header;
