import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const ImagePickerModal = ({ visible, onClose, onSelect }) => {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();
    const s = makeStyles(colors, scaleSize, scaleFont, insets);

    const options = [
        {
            key: 'camera',
            icon: 'camera-outline',
            label: 'Appareil photo',
            desc: 'Prendre une nouvelle photo',
            color: colors.primary,
            bg: colors.primarySoft,
        },
        {
            key: 'gallery',
            icon: 'images-outline',
            label: 'Galerie',
            desc: 'Choisir une image existante',
            color: colors.success,
            bg: colors.successSoft,
        },
    ];

    const handleSelect = (key) => {
        onSelect(key);
    };

    return (
        <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose} statusBarTranslucent>
            <View style={s.overlay}>
                <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />

                <View style={s.sheet}>
                    <View style={s.handle} />

                    <View style={s.header}>
                        <View style={s.headerIcon}>
                            <Ionicons name="image-outline" size={scaleSize(22)} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.title}>Ajouter une pièce</Text>
                            <Text style={s.subtitle}>Sélectionnez la source de l’image</Text>
                        </View>
                    </View>

                    <View style={s.optionsWrap}>
                        {options.map(opt => (
                            <TouchableOpacity
                                key={opt.key}
                                style={s.option}
                                onPress={() => handleSelect(opt.key)}
                                activeOpacity={0.78}
                            >
                                <View style={[s.optionIcon, { backgroundColor: opt.bg }]}>
                                    <Ionicons name={opt.icon} size={scaleSize(24)} color={opt.color} />
                                </View>

                                <View style={s.optionContent}>
                                    <Text style={s.optionTitle}>{opt.label}</Text>
                                    <Text style={s.optionDesc}>{opt.desc}</Text>
                                </View>

                                <View style={s.chevronWrap}>
                                    <Ionicons name="chevron-forward" size={scaleSize(18)} color={colors.textMuted} />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={s.cancelBtn} onPress={onClose} activeOpacity={0.78}>
                        <Text style={s.cancelText}>Annuler</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, insets) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(6,12,24,0.58)',
    },
    sheet: {
        backgroundColor: colors.card,
        borderTopLeftRadius: scaleSize(22),
        borderTopRightRadius: scaleSize(22),
        borderWidth: 1,
        borderColor: colors.border,
        paddingTop: scaleSize(10),
        paddingHorizontal: scaleSize(18),
        paddingBottom: Math.max(insets.bottom, 16) + scaleSize(12),
        elevation: 12,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.14,
        shadowRadius: 18,
    },
    handle: {
        width: scaleSize(44),
        height: scaleSize(5),
        borderRadius: scaleSize(3),
        backgroundColor: colors.borderStrong,
        alignSelf: 'center',
        marginBottom: scaleSize(16),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleSize(12),
        marginBottom: scaleSize(16),
    },
    headerIcon: {
        width: scaleSize(46),
        height: scaleSize(46),
        borderRadius: scaleSize(14),
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: scaleFont(18),
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: scaleFont(12),
        color: colors.textMuted,
        marginTop: scaleSize(3),
    },
    optionsWrap: {
        gap: scaleSize(9),
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleSize(12),
        backgroundColor: colors.background,
        borderRadius: scaleSize(14),
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: scaleSize(12),
        paddingVertical: scaleSize(12),
    },
    optionIcon: {
        width: scaleSize(48),
        height: scaleSize(48),
        borderRadius: scaleSize(14),
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionContent: {
        flex: 1,
        minWidth: 0,
    },
    optionTitle: {
        fontSize: scaleFont(15),
        fontWeight: '800',
        color: colors.text,
    },
    optionDesc: {
        fontSize: scaleFont(12),
        color: colors.textMuted,
        marginTop: scaleSize(2),
    },
    chevronWrap: {
        width: scaleSize(30),
        height: scaleSize(30),
        borderRadius: scaleSize(15),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface2,
    },
    cancelBtn: {
        marginTop: scaleSize(14),
        borderRadius: scaleSize(14),
        paddingVertical: scaleSize(14),
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface2,
    },
    cancelText: {
        fontSize: scaleFont(15),
        fontWeight: '800',
        color: colors.text,
    },
});

export default ImagePickerModal;
