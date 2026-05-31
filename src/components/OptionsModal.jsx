import React from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/theme';

const OptionsModal = ({ visible, onClose, onView, onEdit, onDelete }) => {
    const { colors, scaleSize, scaleFont } = useAppTheme();
    const styles = makeStyles(colors, scaleSize, scaleFont);

    const Option = ({ text, icon, onPress, danger, cancel }) => (
        <TouchableOpacity
            style={[styles.option, cancel && styles.cancelOption]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {icon && (
                <Ionicons
                    name={icon}
                    size={scaleSize(20)}
                    color={danger ? colors.danger : cancel ? colors.textSecondary : colors.text}
                    style={{ marginRight: scaleSize(12) }}
                />
            )}
            <Text style={[styles.optionText, danger && { color: colors.danger }, cancel && { color: colors.textSecondary }]}>
                {text}
            </Text>
        </TouchableOpacity>
    );

    return (
        <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
            <StatusBar barStyle="light-content" backgroundColor="rgba(0,0,0,0.5)" />
            <View style={styles.overlay}>
                <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
                <View style={styles.sheet}>
                    <View style={styles.handle} />
                    {onView && <Option text="Voir les détails" icon="eye-outline" onPress={onView} />}
                    {onEdit && <Option text="Modifier" icon="pencil-outline" onPress={onEdit} />}
                    {onDelete && <Option text="Supprimer" icon="trash-outline" onPress={onDelete} danger />}
                    <View style={styles.separator} />
                    <Option text="Annuler" onPress={onClose} cancel />
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont) => StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    sheet: {
        backgroundColor: colors.card,
        borderTopLeftRadius: scaleSize(20),
        borderTopRightRadius: scaleSize(20),
        paddingBottom: scaleSize(30),
        paddingTop: scaleSize(8),
    },
    handle: {
        width: scaleSize(40), height: scaleSize(4),
        borderRadius: scaleSize(2), backgroundColor: colors.border,
        alignSelf: 'center', marginBottom: scaleSize(12),
    },
    option: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: scaleSize(15), paddingHorizontal: scaleSize(20),
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
    },
    cancelOption: {
        marginHorizontal: scaleSize(16), marginTop: scaleSize(8),
        borderRadius: scaleSize(12), borderWidth: 1,
        borderColor: colors.border, borderBottomWidth: 1,
        backgroundColor: colors.background,
    },
    optionText: { fontSize: scaleFont(15), fontWeight: '500', color: colors.text },
});

export default OptionsModal;