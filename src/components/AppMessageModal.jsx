import React from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';

const TYPE_CONFIG = {
    error: { icon: 'alert-circle-outline', tone: 'danger' },
    warning: { icon: 'warning-outline', tone: 'warning' },
    success: { icon: 'checkmark-circle-outline', tone: 'success' },
    info: { icon: 'information-circle-outline', tone: 'primary' },
};

const AppMessageModal = ({
    visible,
    title = 'Message',
    message = '',
    type = 'error',
    buttonText = 'Compris',
    onClose,
}) => {
    const { colors, isDarkMode } = useAppTheme();
    const { width } = useWindowDimensions();
    const styles = makeStyles(colors, scaleSize, scaleFont, width, isDarkMode);
    const config = TYPE_CONFIG[type] || TYPE_CONFIG.error;
    const toneColor = colors[config.tone] || colors.primary;
    const softColor = colors[config.tone + 'Soft'] || colors.primarySoft;

    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <View style={[styles.iconWrap, { backgroundColor: softColor }]}>
                        <Ionicons name={config.icon} size={scaleSize(34)} color={toneColor} />
                    </View>

                    <Text style={styles.title}>{title}</Text>

                    <ScrollView
                        style={styles.messageScroll}
                        contentContainerStyle={styles.messageContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <Text style={styles.message}>{message || 'Une erreur est survenue.'}</Text>
                    </ScrollView>

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: toneColor }]}
                        onPress={onClose}
                        activeOpacity={0.85}
                    >
                        <Text style={styles.buttonText}>{buttonText}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, width, isDarkMode) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: scaleSize(18),
        backgroundColor: 'rgba(0,0,0,0.48)',
    },
    card: {
        width: Math.min(width - scaleSize(36), scaleSize(420)),
        maxHeight: '78%',
        backgroundColor: colors.card,
        borderRadius: scaleSize(20),
        borderWidth: 1,
        borderColor: colors.border,
        padding: scaleSize(22),
        alignItems: 'center',
        elevation: isDarkMode ? 0 : 2,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDarkMode ? 0 : 0.08,
        shadowRadius: 10,
    },
    iconWrap: {
        width: scaleSize(66),
        height: scaleSize(66),
        borderRadius: scaleSize(33),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: scaleSize(14),
    },
    title: {
        fontSize: scaleFont(18),
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
        marginBottom: scaleSize(8),
    },
    messageScroll: {
        width: '100%',
        maxHeight: scaleSize(240),
        marginBottom: scaleSize(18),
    },
    messageContent: {
        paddingHorizontal: scaleSize(2),
    },
    message: {
        fontSize: scaleFont(14),
        lineHeight: scaleSize(22),
        color: colors.textSecondary,
        textAlign: 'center',
    },
    button: {
        width: '100%',
        minHeight: scaleSize(48),
        borderRadius: scaleSize(12),
        paddingVertical: scaleSize(10),
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: scaleFont(15),
        fontWeight: '700',
    },
});

export default AppMessageModal;
