import React from 'react';
import { View, Text, StyleSheet, StatusBar, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';
import { useTranslation } from 'react-i18next';

type HeaderAction = {
    onPress: () => void;
    icon?: React.ComponentProps<typeof Ionicons>['name'];
    accessibilityLabel?: string;
    element?: React.ReactNode;
};

type HeaderProps = {
    title: string;
    showBackButton?: boolean;
    showBack?: boolean;
    showMenu?: boolean;
    titleAlign?: 'center' | 'left';
    onBack?: () => void;
    onMenu?: () => void;
    leftAction?: HeaderAction;
    rightAction?: HeaderAction;
    rightComponent?: React.ReactNode;
};

type HeaderIconButtonProps = {
    icon: React.ComponentProps<typeof Ionicons>['name'];
    accessibilityLabel: string;
    onPress: () => void;
    children?: React.ReactNode;
};

const MenuIcon = ({ color }: { color: string }) => (
    <Svg width={scaleSize(24)} height={scaleSize(24)} viewBox="0 0 24 24" fill="none">
        <Path d="M4 6h16M4 12h11M4 18h16" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
);

export const HeaderIconButton = ({ icon, accessibilityLabel, onPress, children }: HeaderIconButtonProps) => {
    const { colors } = useAppTheme();

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.iconBtn,
                { backgroundColor: pressed ? colors.surfacePressed : colors.surface2 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            hitSlop={4}
        >
            {children || (icon === 'menu-outline'
                ? <MenuIcon color={colors.text} />
                : <Ionicons name={icon} size={scaleSize(23)} color={colors.text} />)}
        </Pressable>
    );
};

const Header = ({
    title,
    showBackButton,
    showBack,
    showMenu = true,
    titleAlign = 'center',
    onBack,
    onMenu,
    leftAction,
    rightAction,
    rightComponent = null,
}: HeaderProps) => {
    const { colors } = useAppTheme();
    const { t } = useTranslation();
    const navigation = useNavigation<any>();
    const s = makeStyles(colors);
    const backVisible = showBack ?? showBackButton ?? true;
    const menuAction = onMenu || (() => navigation.navigate('Settings'));

    const renderButton = (
        action: HeaderAction | undefined,
        fallbackIcon: React.ComponentProps<typeof Ionicons>['name'],
        fallbackLabel: string,
        fallbackPress: () => void,
    ) => {
        if (!action && !fallbackPress) return <View style={s.sideSlot} />;
        return (
            <HeaderIconButton
                icon={action?.icon || fallbackIcon}
                accessibilityLabel={action?.accessibilityLabel || fallbackLabel}
                onPress={action?.onPress || fallbackPress}
            >
                {action?.element}
            </HeaderIconButton>
        );
    };

    const backPress = onBack || (() => {
        if (navigation.canGoBack()) navigation.goBack();
    });

    return (
        <View style={s.wrapper}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />
            <View style={s.row}>
                <View style={s.sideSlot}>
                    {backVisible || leftAction ? renderButton(leftAction, 'chevron-back', 'Retour', backPress) : null}
                </View>
                <View style={[s.titleSlot, titleAlign === 'left' && s.titleSlotLeft]} pointerEvents="none">
                <Text style={[s.title, titleAlign === 'left' && s.titleLeft]} numberOfLines={1} ellipsizeMode="tail">{t(title)}</Text>
                </View>
                <View style={[s.sideSlot, s.rightSlot]}>
                    {rightComponent ? rightComponent : rightAction ? renderButton(rightAction, 'ellipsis-horizontal', 'Action', menuAction) : showMenu ? renderButton(undefined, 'menu-outline', 'Ouvrir le menu', menuAction) : null}
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    iconBtn: {
        width: scaleSize(40),
        height: scaleSize(40),
        borderRadius: scaleSize(12),
        alignItems: 'center',
        justifyContent: 'center',
    },
});

const makeStyles = (colors: any) => StyleSheet.create({
    wrapper: {
        backgroundColor: colors.card,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
    },
    row: {
        height: scaleSize(56),
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scaleSize(16),
    },
    sideSlot: {
        width: scaleSize(44),
        height: scaleSize(44),
        alignItems: 'center',
        justifyContent: 'center',
    },
    rightSlot: { marginLeft: 'auto' },
    titleSlot: {
        flex: 1,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: scaleSize(6),
    },
    titleSlotLeft: { alignItems: 'flex-start' },
    title: {
        maxWidth: '100%',
        fontSize: scaleFont(18),
        lineHeight: scaleFont(24),
        fontWeight: '600',
        color: colors.text,
        textAlign: 'center',
        letterSpacing: 0,
    },
    titleLeft: { textAlign: 'left' },
});

export { Header as AppHeader };
export default Header;
