import React, { useState, useCallback, useRef } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, ActivityIndicator,
    StatusBar, Keyboard, StyleSheet, Animated,
    KeyboardAvoidingView, Platform, ScrollView, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import { img } from '../../constants';

const LoginScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();
    const { login } = useAuth();

    const [form, setForm] = useState({ email: '', password: '', secureText: true });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [focusedField, setFocusedField] = useState(null);
    const passwordRef = useRef(null);
    const shakeAnim = useRef(new Animated.Value(0)).current;

    const shake = () => {
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    const handleLogin = async () => {
        Keyboard.dismiss();
        if (!form.email || !form.password) { setError('Veuillez remplir tous les champs'); shake(); return; }
        setLoading(true); setError('');
        try {
            await login(form.email, form.password);
        } catch (err) { setError(err.message); shake(); }
        finally { setLoading(false); }
    };

    const set = useCallback((field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (error) setError('');
    }, [error]);

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <ScrollView
                    contentContainerStyle={s.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                >
                    <Animated.View style={[s.formPanel, { transform: [{ translateX: shakeAnim }] }]}>
                        <View style={s.logoWrap}>
                            <View style={s.logoBox}>
                                <Image source={img.logo} style={s.logoImg} resizeMode="contain" />
                            </View>
                        </View>
                        <View style={s.formTopRow}>
                            <View style={[s.formAccentBar, { backgroundColor: colors.primary }]} />
                            <Text style={s.formEyebrow}>PORTAIL D'ACCÈS</Text>
                        </View>
                        <Text style={s.formTitle}>Connexion</Text>
                        <Text style={s.formSub}>Connectez-vous pour accéder au tableau de bord</Text>

                        {!!error && (
                            <View style={s.errBox}>
                                <Ionicons name="alert-circle-outline" size={scaleSize(15)} color={colors.danger} />
                                <Text style={s.errText}>{error}</Text>
                            </View>
                        )}

                        <View style={s.fieldWrap}>
                            <Text style={s.fieldLabel}>Adresse email</Text>
                            <View style={[s.inputBox, focusedField === 'email' && { borderColor: colors.primary, borderWidth: 1.5 }]}>
                                <View style={s.inputPre}>
                                    <Ionicons
                                        name="mail-outline"
                                        size={scaleSize(16)}
                                        color={focusedField === 'email' ? colors.primary : colors.textMuted}
                                    />
                                </View>
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    placeholder="votre@email.com"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    value={form.email}
                                    onChangeText={v => set('email', v)}
                                    onFocus={() => setFocusedField('email')}
                                    onBlur={() => setFocusedField(null)}
                                    onSubmitEditing={() => passwordRef.current?.focus()}
                                />
                            </View>
                        </View>

                        <View style={s.fieldWrap}>
                            <Text style={s.fieldLabel}>Mot de passe</Text>
                            <View style={[s.inputBox, focusedField === 'password' && { borderColor: colors.primary, borderWidth: 1.5 }]}>
                                <View style={s.inputPre}>
                                    <Ionicons
                                        name="lock-closed-outline"
                                        size={scaleSize(16)}
                                        color={focusedField === 'password' ? colors.primary : colors.textMuted}
                                    />
                                </View>
                                <TextInput
                                    ref={passwordRef}
                                    style={[s.input, { color: colors.text }]}
                                    placeholder="Minimum 6 caractères"
                                    placeholderTextColor={colors.textMuted}
                                    secureTextEntry={form.secureText}
                                    returnKeyType="done"
                                    value={form.password}
                                    onChangeText={v => set('password', v)}
                                    onFocus={() => setFocusedField('password')}
                                    onBlur={() => setFocusedField(null)}
                                    onSubmitEditing={handleLogin}
                                />
                                <TouchableOpacity onPress={() => set('secureText', !form.secureText)} style={s.eyeBtn}>
                                    <Ionicons name={form.secureText ? 'eye-off-outline' : 'eye-outline'} size={scaleSize(16)} color={colors.textMuted} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={[s.btn, { backgroundColor: colors.primary }, loading && { opacity: 0.72 }]}
                            onPress={handleLogin}
                            disabled={loading}
                            activeOpacity={0.84}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <View style={s.btnInner}>
                                    <Text style={s.btnText}>Se connecter</Text>
                                    <View style={s.btnArrow}>
                                        <Ionicons name="arrow-forward" size={scaleSize(15)} color={colors.primary} />
                                    </View>
                                </View>
                            )}
                        </TouchableOpacity>

                        {/* <TouchableOpacity style={s.forgotLink} onPress={() => navigation.navigate('ForgotPassword')}>
                            <Text style={[s.forgotLinkText, { color: colors.textMuted }]}>Mot de passe oublié ?</Text>
                        </TouchableOpacity> */}

                        <View style={s.footerRow}>
                            <View style={[s.footerDot, { backgroundColor: colors.divider }]} />
                            <Text style={[s.footerText, { color: colors.textMuted }]}>Accès réservé aux utilisateurs autorisés</Text>
                            <View style={[s.footerDot, { backgroundColor: colors.divider }]} />
                        </View>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => {
    const PAD = scaleSize(isTablet ? 40 : 24);
    return StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        scroll: { flexGrow: 1, justifyContent: 'center', padding: PAD },
        formPanel: { maxWidth: 400, width: '100%', alignSelf: 'center' },
        logoWrap: { alignItems: 'center', marginBottom: scaleSize(20) },
        logoBox: {
            width: scaleSize(130), height: scaleSize(130),
            borderRadius: scaleSize(28),
            justifyContent: 'center', alignItems: 'center',
        },
        logoImg: { width: scaleSize(100), height: scaleSize(100) },
        formTopRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(10), marginBottom: scaleSize(14) },
        formAccentBar: { width: scaleSize(3), height: scaleSize(16), borderRadius: scaleSize(2) },
        formEyebrow: { fontSize: scaleFont(10), fontWeight: '700', color: colors.textMuted, letterSpacing: 2 },
        formTitle: { fontSize: scaleFont(26), fontWeight: '900', color: colors.text, letterSpacing: -0.5, marginBottom: scaleSize(5) },
        formSub: { fontSize: scaleFont(13), color: colors.textMuted, lineHeight: scaleFont(20), marginBottom: scaleSize(22) },
        errBox: {
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.dangerSoft, borderRadius: scaleSize(10),
            paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(12),
            marginBottom: scaleSize(16),
            borderLeftWidth: 3, borderLeftColor: colors.danger,
            gap: scaleSize(8),
        },
        errText: { flex: 1, fontSize: scaleFont(13), color: colors.danger, fontWeight: '500' },
        fieldWrap: { marginBottom: scaleSize(14) },
        fieldLabel: { fontSize: scaleFont(12), fontWeight: '700', color: colors.text, marginBottom: scaleSize(8), letterSpacing: 0.2 },
        inputBox: {
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.inputBg,
            borderRadius: scaleSize(14),
            borderWidth: 1, borderColor: colors.border,
            overflow: 'hidden',
        },
        inputPre: { width: scaleSize(48), height: scaleSize(52), justifyContent: 'center', alignItems: 'center' },
        input: { flex: 1, fontSize: scaleFont(14), paddingRight: scaleSize(14), paddingVertical: scaleSize(14) },
        eyeBtn: { paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(14) },
        btn: {
            borderRadius: scaleSize(14),
            paddingVertical: scaleSize(16),
            alignItems: 'center', justifyContent: 'center',
            marginTop: scaleSize(8), marginBottom: scaleSize(20),
            elevation: 4,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
        },
        btnInner: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(12) },
        btnText: { color: '#fff', fontSize: scaleFont(15), fontWeight: '800', letterSpacing: 0.4 },
        btnArrow: {
            width: scaleSize(26), height: scaleSize(26),
            borderRadius: scaleSize(13),
            backgroundColor: '#fff',
            justifyContent: 'center', alignItems: 'center',
        },
        forgotLink: { alignItems: 'center', paddingVertical: scaleSize(4), marginTop: -scaleSize(10), marginBottom: scaleSize(18) },
        forgotLinkText: { fontSize: scaleFont(12), fontWeight: '500' },
        footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: scaleSize(8) },
        footerDot: { width: scaleSize(4), height: scaleSize(4), borderRadius: scaleSize(2) },
        footerText: { fontSize: scaleFont(11), fontWeight: '500' },
    });
};

export default LoginScreen;
