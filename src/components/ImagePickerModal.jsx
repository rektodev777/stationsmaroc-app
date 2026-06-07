import React from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { scaleSize, scaleFont } from '../theme/theme';

const ImagePickerModal = ({ visible, onClose, onSelect }) => {
    const s = makeStyles();

    const options = [
        { key: 'camera',  icon: 'camera-outline',   label: 'Prendre une photo',     desc: 'Utiliser l\'appareil photo' },
        { key: 'gallery', icon: 'images-outline',    label: 'Choisir dans la galerie', desc: 'Parcourir vos photos' },
    ];

    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose} statusBarTranslucent>
            <View style={s.overlay}>
                <TouchableOpacity style={s.backdropTouch} activeOpacity={1} onPress={onClose} />
                <View style={s.sheet}>
                    <View style={s.handle} />
                    <View style={s.header}>
                        <View style={s.headerLine}>
                            <View style={s.headerIconWrap}>
                                <Ionicons name="image-outline" size={scaleSize(18)} color="#8E8E93" />
                            </View>
                            <Text style={s.headerTitle}>Ajouter une photo</Text>
                        </View>
                        <Text style={s.headerDesc}>Choisissez une source</Text>
                    </View>

                    <View style={s.divider} />

                    {options.map((opt, idx) => (
                        <TouchableOpacity
                            key={opt.key}
                            style={[s.optionRow, idx === 0 && { borderBottomWidth: 0 }]}
                            onPress={() => onSelect(opt.key)}
                            activeOpacity={0.7}
                        >
                            <View style={s.optionIconWrap}>
                                <View style={s.iconCircle}>
                                    <Ionicons name={opt.icon} size={scaleSize(24)} color="#007AFF" />
                                </View>
                            </View>
                            <View style={s.optionTextWrap}>
                                <Text style={s.optionLabel}>{opt.label}</Text>
                                <Text style={s.optionDesc}>{opt.desc}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={scaleSize(18)} color="#C7C7CC" />
                        </TouchableOpacity>
                    ))}

                    <View style={s.divider} />

                    <TouchableOpacity style={s.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                        <Text style={s.cancelText}>Annuler</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = () => {
    const S = scaleSize;
    const F = scaleFont;
    return {
        overlay: {
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0,0,0,0.45)',
        },
        backdropTouch: {
            flex: 1,
        },
        sheet: {
            backgroundColor: '#F2F2F6',
            borderTopLeftRadius: S(20),
            borderTopRightRadius: S(20),
            paddingTop: S(8),
            paddingHorizontal: S(20),
            paddingBottom: S(40),
        },
        handle: {
            width: S(36),
            height: S(5),
            borderRadius: S(3),
            backgroundColor: '#C7C7CC',
            alignSelf: 'center',
            marginBottom: S(12),
        },
        header: {
            marginBottom: S(8),
        },
        headerLine: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: S(8),
        },
        headerIconWrap: {
            width: S(28),
            height: S(28),
            borderRadius: S(7),
            backgroundColor: '#E8E8ED',
            justifyContent: 'center',
            alignItems: 'center',
        },
        headerTitle: {
            fontSize: F(17),
            fontWeight: '700',
            color: '#000',
        },
        headerDesc: {
            fontSize: F(13),
            color: '#8E8E93',
            marginTop: S(2),
            marginLeft: S(36),
        },
        divider: {
            height: 1,
            backgroundColor: '#E5E5EA',
            marginVertical: S(8),
        },
        optionRow: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#fff',
            borderRadius: S(12),
            paddingVertical: S(14),
            paddingHorizontal: S(14),
            marginBottom: S(6),
            gap: S(12),
            elevation: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 3,
        },
        optionIconWrap: {},
        iconCircle: {
            width: S(44),
            height: S(44),
            borderRadius: S(22),
            backgroundColor: '#007AFF10',
            justifyContent: 'center',
            alignItems: 'center',
        },
        optionTextWrap: { flex: 1 },
        optionLabel: {
            fontSize: F(15),
            fontWeight: '600',
            color: '#000',
        },
        optionDesc: {
            fontSize: F(12),
            color: '#8E8E93',
            marginTop: S(2),
        },
        cancelBtn: {
            backgroundColor: '#fff',
            borderRadius: S(12),
            paddingVertical: S(15),
            alignItems: 'center',
            elevation: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 3,
        },
        cancelText: {
            fontSize: F(15),
            fontWeight: '600',
            color: '#007AFF',
        },
    };
};

export default ImagePickerModal;
