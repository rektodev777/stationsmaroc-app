import React from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const OptionsModal = ({ visible, onClose, onView, onEdit, onDelete }) => {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();
    const styles = makeStyles(colors, scaleSize, scaleFont, insets);

    const hasAny = onView || onEdit || onDelete;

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
        <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose} statusBarTranslucent>
            <View style={styles.overlay}>
                <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
                <View style={styles.sheet}>
                    <View style={styles.handle} />
                    {onView && <Option text="Voir les détails" icon="eye-outline" onPress={onView} />}
                    {onEdit && <Option text="Modifier" icon="pencil-outline" onPress={onEdit} />}
                    {onDelete && <Option text="Supprimer" icon="trash-outline" onPress={onDelete} danger />}
                    {hasAny && <View style={styles.separator} />}
                    <Option text="Annuler" onPress={onClose} cancel />
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, insets) => StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(6,12,24,0.52)' },
    sheet: {
        backgroundColor: colors.card,
        borderTopLeftRadius: scaleSize(20),
        borderTopRightRadius: scaleSize(20),
        paddingBottom: Math.max(insets.bottom, 16) + 8,
        paddingTop: scaleSize(10),
        borderWidth: 1,
        borderColor: colors.border,
    },
    handle: {
        width: scaleSize(44), height: scaleSize(4),
        borderRadius: scaleSize(2), backgroundColor: colors.border,
        alignSelf: 'center', marginBottom: scaleSize(12),
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginHorizontal: scaleSize(20),
        marginVertical: scaleSize(4),
    },
    option: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: scaleSize(15), paddingHorizontal: scaleSize(20),
    },
    cancelOption: {
        marginHorizontal: scaleSize(16), marginTop: scaleSize(8),
        borderRadius: scaleSize(14), borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    optionText: { fontSize: scaleFont(15), fontWeight: '600', color: colors.text },
});

export default OptionsModal;
