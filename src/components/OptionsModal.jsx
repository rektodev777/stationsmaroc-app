import React from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';
import { useTranslation } from 'react-i18next';

const OptionsModal = ({ visible, onClose, onView, onEdit, onDelete, title = 'Actions', subtitle, summary }) => {
    const { colors } = useAppTheme();
    const { t } = useTranslation();
    const insets = useSafeAreaInsets();
    const styles = makeStyles(colors, scaleSize, scaleFont, insets);

    const hasAny = onView || onEdit || onDelete;
    const handleOptionPress = (callback, tone) => {
        if (!callback) return;
        if (tone === 'danger') {
            onClose();
            setTimeout(callback, 280);
            return;
        }
        callback();
    };

    const Option = ({ text, icon, onPress, tone = 'neutral', cancel }) => (
        <TouchableOpacity
            style={[styles.option, cancel && styles.cancelOption]}
            onPress={() => handleOptionPress(onPress, tone)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={text}
        >
            {icon && (
                <View style={[styles.optionIcon, tone === 'view' && styles.viewIcon, tone === 'danger' && styles.dangerIcon]}>
                    <Ionicons name={icon} size={scaleSize(18)} color={tone === 'danger' ? colors.danger : tone === 'view' ? colors.primary : colors.textSecondary} />
                </View>
            )}
            <Text style={[styles.optionText, tone === 'danger' && { color: colors.danger }, cancel && { textAlign: 'center' }]}>
                {text}
            </Text>
            {!cancel && <Ionicons name="chevron-forward" size={scaleSize(16)} color={colors.textMuted} />}
        </TouchableOpacity>
    );

    return (
        <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose} statusBarTranslucent>
            <View style={styles.overlay}>
                <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} accessibilityLabel="Fermer le menu d’actions" />
                <View style={styles.sheet}>
                    <View style={styles.handle} />
                    <View style={styles.context}>
                        <Text style={styles.contextTitle}>{t(title)}</Text>
                        {subtitle ? <Text style={styles.contextSubtitle} numberOfLines={2}>{subtitle}</Text> : null}
                        {summary ? <Text style={styles.contextSummary} numberOfLines={1}>{summary}</Text> : null}
                    </View>
                    {onView && <Option text={t('Voir les détails')} icon="eye-outline" onPress={onView} tone="view" />}
                    {onEdit && <Option text={t('Modifier')} icon="pencil-outline" onPress={onEdit} />}
                    {onDelete && <Option text={t('Supprimer')} icon="trash-outline" onPress={onDelete} tone="danger" />}
                    {hasAny && <View style={styles.separator} />}
                    <Option text={t('Annuler')} onPress={onClose} cancel />
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, insets) => StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.48)' },
    sheet: {
        backgroundColor: colors.card,
        borderTopLeftRadius: scaleSize(24),
        borderTopRightRadius: scaleSize(24),
        paddingBottom: Math.max(insets.bottom, scaleSize(16)) + scaleSize(8),
        paddingTop: scaleSize(9),
        paddingHorizontal: scaleSize(18),
        borderTopWidth: 1,
        borderColor: colors.border,
    },
    handle: {
        width: scaleSize(38), height: scaleSize(4),
        borderRadius: scaleSize(2), backgroundColor: colors.border,
        alignSelf: 'center', marginBottom: scaleSize(12),
    },
    context: { paddingBottom: scaleSize(12), marginBottom: scaleSize(5), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    contextTitle: { fontSize: scaleFont(16), fontWeight: '700', color: colors.text },
    contextSubtitle: { fontSize: scaleFont(13), color: colors.textSecondary, marginTop: scaleSize(4) },
    contextSummary: { fontSize: scaleFont(14), fontWeight: '700', color: colors.primary, marginTop: scaleSize(3) },
    separator: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginHorizontal: scaleSize(2),
        marginTop: scaleSize(4),
        marginBottom: scaleSize(8),
    },
    option: {
        minHeight: scaleSize(52),
        flexDirection: 'row', alignItems: 'center', gap: scaleSize(11),
        paddingVertical: scaleSize(6), paddingHorizontal: scaleSize(2),
    },
    optionIcon: { width: scaleSize(38), height: scaleSize(38), borderRadius: scaleSize(11), alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 },
    viewIcon: { backgroundColor: colors.primarySoft },
    dangerIcon: { backgroundColor: colors.dangerSoft },
    cancelOption: {
        minHeight: scaleSize(48), justifyContent: 'center',
        borderRadius: scaleSize(12), borderWidth: 1,
        borderColor: colors.border, backgroundColor: colors.surface2,
    },
    optionText: { flex: 1, fontSize: scaleFont(14), fontWeight: '600', color: colors.text },
});

export default OptionsModal;
