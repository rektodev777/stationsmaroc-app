import React, { useRef, useState } from 'react';
import {
    View, Text, Modal, TouchableOpacity,
    StyleSheet, ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';
import { useTranslation } from 'react-i18next';

const ConfirmDeleteModal = ({
    visible, onCancel, onConfirm,
    title = 'Confirmer la suppression',
    itemName = '',
    description,
    summary,
    warningText = 'Cette action est irréversible.',
    errorMessage,
    cancelText = 'Annuler',
    confirmText = 'Supprimer',
}) => {
    const { colors, isDarkMode } = useAppTheme();
    const { t } = useTranslation();
    const { width } = useWindowDimensions();
    const [isDeleting, setIsDeleting] = useState(false);
    const deleteLock = useRef(false);
    const styles = makeStyles(colors, scaleSize, scaleFont, width, isDarkMode);

    const handleConfirm = async () => {
        if (deleteLock.current) return;
        deleteLock.current = true;
        setIsDeleting(true);
        try {
            await onConfirm();
        } catch {
            // The calling screen owns its error message and keeps this dialog open.
        } finally {
            deleteLock.current = false;
            setIsDeleting(false);
        }
    };

    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={() => !isDeleting && onCancel()} statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <View style={styles.iconWrap}>
                        <Ionicons name="trash-outline" size={scaleSize(32)} color={colors.danger} />
                    </View>

                    <Text style={styles.title}>{t(title)}</Text>
                    <Text style={styles.message}>
                        {description || (itemName ? t('Voulez-vous supprimer « {{itemName}} » ?', { itemName }) : t('Êtes-vous sûr de vouloir supprimer cet élément ?'))}
                    </Text>

                    {summary ? (
                        <View style={styles.summary}>
                            {summary.title ? <Text style={styles.summaryTitle}>{summary.title}</Text> : null}
                            {summary.amount ? <Text style={styles.summaryAmount}>{summary.amount}</Text> : null}
                        </View>
                    ) : null}

                    {warningText ? (
                        <View style={styles.warningRow}>
                            <Ionicons name="alert-circle-outline" size={scaleSize(15)} color={colors.danger} />
                            <Text style={styles.warningText}>{t(warningText)}</Text>
                        </View>
                    ) : null}

                    {errorMessage ? (
                        <View style={styles.errorBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
                            <Ionicons name="alert-circle-outline" size={scaleSize(16)} color={colors.danger} />
                            <Text style={styles.errorText}>{errorMessage}</Text>
                        </View>
                    ) : null}

                    <View style={styles.btnRow}>
                        {/* Annuler */}
                        <TouchableOpacity
                            style={[styles.btn, styles.cancelBtn]}
                            onPress={onCancel}
                            disabled={isDeleting}
                            accessibilityRole="button"
                        >
                            <Text style={[styles.btnText, { color: colors.text }]}>{t(cancelText)}</Text>
                        </TouchableOpacity>

                        {/* Supprimer */}
                        <TouchableOpacity
                            style={[styles.btn, styles.deleteBtn, isDeleting && { opacity: 0.7 }]}
                            onPress={handleConfirm}
                            disabled={isDeleting}
                            accessibilityRole="button"
                            accessibilityState={{ disabled: isDeleting, busy: isDeleting }}
                        >
                            {isDeleting
                                ? <ActivityIndicator color="#fff" size="small" />
                                : <Text style={[styles.btnText, { color: '#fff' }]}>{t(confirmText)}</Text>
                            }
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, width, isDarkMode) => StyleSheet.create({
    overlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.48)',
        justifyContent: 'center', alignItems: 'center',
        paddingHorizontal: scaleSize(24),
    },
    card: {
        width: Math.min(width - scaleSize(48), scaleSize(380)),
        backgroundColor: colors.card,
        borderRadius: scaleSize(20),
        borderWidth: 1,
        borderColor: colors.border,
        padding: scaleSize(22),
        alignItems: 'center',
        elevation: isDarkMode ? 0 : 2,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDarkMode ? 0 : 0.08, shadowRadius: 10,
    },
    iconWrap: {
        width: scaleSize(60), height: scaleSize(60),
        borderRadius: scaleSize(17),
        backgroundColor: colors.dangerSoft,
        justifyContent: 'center', alignItems: 'center',
        marginBottom: scaleSize(16),
    },
    title: {
        fontSize: scaleFont(19), fontWeight: '700',
        color: colors.text, textAlign: 'center',
        marginBottom: scaleSize(7),
    },
    message: {
        fontSize: scaleFont(13), color: colors.textSecondary,
        textAlign: 'center', lineHeight: scaleSize(19),
        marginBottom: scaleSize(13),
    },
    summary: { width: '100%', backgroundColor: colors.surface2, borderRadius: scaleSize(12), padding: scaleSize(12), marginBottom: scaleSize(12) },
    summaryTitle: { color: colors.text, fontSize: scaleFont(13), fontWeight: '600' },
    summaryAmount: { color: colors.primary, fontSize: scaleFont(14), fontWeight: '700', marginTop: scaleSize(3), fontVariant: ['tabular-nums'] },
    warningRow: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: scaleSize(6), marginBottom: scaleSize(16) },
    warningText: { flex: 1, color: colors.danger, fontSize: scaleFont(12), fontWeight: '500' },
    errorBox: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: scaleSize(7), backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: colors.danger, borderRadius: scaleSize(10), padding: scaleSize(10), marginBottom: scaleSize(12) },
    errorText: { flex: 1, color: colors.danger, fontSize: scaleFont(12), lineHeight: scaleFont(17) },
    btnRow: { flexDirection: 'row', gap: scaleSize(10), width: '100%' },
    btn: {
        flex: 1, minHeight: scaleSize(48),
        borderRadius: scaleSize(12), alignItems: 'center', justifyContent: 'center',
    },
    cancelBtn: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
    deleteBtn: { backgroundColor: colors.danger },
    btnText: { fontSize: scaleFont(15), fontWeight: '700' },
});

export default ConfirmDeleteModal;
