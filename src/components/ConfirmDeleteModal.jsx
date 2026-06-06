import React, { useState } from 'react';
import {
    View, Text, Modal, TouchableOpacity,
    StyleSheet, ActivityIndicator, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const { width } = Dimensions.get('window');

const ConfirmDeleteModal = ({
    visible, onCancel, onConfirm,
    title = 'Confirmer la suppression',
    itemName = '',
    cancelText = 'Annuler',
    confirmText = 'Supprimer',
}) => {
    const { colors } = useAppTheme();
    const [isDeleting, setIsDeleting] = useState(false);
    const styles = makeStyles(colors, scaleSize, scaleFont);

    const handleConfirm = async () => {
        setIsDeleting(true);
        try {
            await onConfirm();
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    {/* Icône */}
                    <View style={styles.iconWrap}>
                        <Ionicons name="trash-outline" size={scaleSize(32)} color={colors.danger} />
                    </View>

                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.message}>
                        {itemName
                            ? 'Voulez-vous supprimer "' + itemName + '" ?'
                            : 'Êtes-vous sûr de vouloir supprimer cet élément ?'
                        }
                        {'\n'}Cette action est irréversible.
                    </Text>

                    <View style={styles.btnRow}>
                        {/* Annuler */}
                        <TouchableOpacity
                            style={[styles.btn, styles.cancelBtn]}
                            onPress={onCancel}
                            disabled={isDeleting}
                        >
                            <Text style={[styles.btnText, { color: colors.text }]}>{cancelText}</Text>
                        </TouchableOpacity>

                        {/* Supprimer */}
                        <TouchableOpacity
                            style={[styles.btn, styles.deleteBtn, isDeleting && { opacity: 0.7 }]}
                            onPress={handleConfirm}
                            disabled={isDeleting}
                        >
                            {isDeleting
                                ? <ActivityIndicator color="#fff" size="small" />
                                : <Text style={[styles.btnText, { color: '#fff' }]}>{confirmText}</Text>
                            }
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont) => StyleSheet.create({
    overlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center', alignItems: 'center',
    },
    card: {
        width: Math.min(width * 0.88, 400),
        backgroundColor: colors.card,
        borderRadius: scaleSize(20),
        padding: scaleSize(24),
        alignItems: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, shadowRadius: 12,
    },
    iconWrap: {
        width: scaleSize(64), height: scaleSize(64),
        borderRadius: scaleSize(32),
        backgroundColor: colors.danger + '15',
        justifyContent: 'center', alignItems: 'center',
        marginBottom: scaleSize(16),
    },
    title: {
        fontSize: scaleFont(18), fontWeight: '700',
        color: colors.text, textAlign: 'center',
        marginBottom: scaleSize(10),
    },
    message: {
        fontSize: scaleFont(14), color: colors.textSecondary,
        textAlign: 'center', lineHeight: scaleSize(22),
        marginBottom: scaleSize(24),
    },
    btnRow: { flexDirection: 'row', gap: scaleSize(10), width: '100%' },
    btn: {
        flex: 1, paddingVertical: scaleSize(13),
        borderRadius: scaleSize(12), alignItems: 'center', justifyContent: 'center',
    },
    cancelBtn: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
    deleteBtn: { backgroundColor: colors.danger },
    btnText: { fontSize: scaleFont(15), fontWeight: '700' },
});

export default ConfirmDeleteModal;