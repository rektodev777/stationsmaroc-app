import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, ActivityIndicator,
    StatusBar, Keyboard, StyleSheet, Animated,
    Image, KeyboardAvoidingView, Platform, ScrollView,
    useWindowDimensions, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import { img } from '../../constants';
import GradientView from '../../components/GradientView';

const LoginScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();
    const { login } = useAuth();
    const { width: screenWidth } = useWindowDimensions();

    const [isLandscape, setIsLandscape] = useState(() =>
        Dimensions.get('screen').width > Dimensions.get('screen').height
    );
    useEffect(() => {
        const sub = Dimensions.addEventListener('change', ({ screen }) => {
            if (screen) setIsLandscape(screen.width > screen.height);
        });
        return () => sub?.remove();
    }, []);
    const splitLayout = isTablet && isLandscape;

    const [form, setForm] = useState({ email: '', password: '', secureText: true });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [focusedField, setFocusedField] = useState(null);
    const passwordRef = useRef(null);
    const shakeAnim = useRef(new Animated.Value(0)).current;
    const fadeIn = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeIn, { toValue: 1, duration: 600, delay: 100, useNativeDriver: true }).start();
    }, []);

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

    const s = useMemo(() => makeStyles(colors, scaleSize, scaleFont, isTablet, screenWidth, splitLayout),
        [colors, scaleSize, scaleFont, isTablet, screenWidth, splitLayout]);

    const HeroPanel = () => (
        <GradientView colors={[colors.heroBase, colors.heroDark]} style={s.hero}>
            <View style={s.geoDec1} />
            <View style={s.geoDec2} />
            <View style={s.geoDec3} />
            <View style={s.geoLine1} />
            <View style={s.geoLine2} />
            <Animated.View style={[s.heroContent, { opacity: fadeIn }]}>
                <View style={s.logoRow}>
                    <View style={s.logoBox}>
                        <Image source={img.logo} style={s.logo} resizeMode="contain" />
                    </View>
                    <View style={s.logoBranding}>
                        <Text style={s.appName}>Station Maroc</Text>
                        <View style={s.tagRow}>
                            <View style={s.tagDot} />
                            <Text style={s.tagline}>Gestion de stations-service</Text>
                        </View>
                    </View>
                </View>
                <View style={s.heroDivider} />
                {splitLayout && (
                    <View style={s.heroHeadWrap}>
                        <Text style={s.heroHead}>Gérez votre{'\n'}réseau de{'\n'}stations.</Text>
                        <Text style={s.heroSub}>Tableau de bord complet pour{'\n'}le suivi et la gestion en temps réel.</Text>
                    </View>
                )}
            </Animated.View>
        </GradientView>
    );

    const FormPanel = () => (
        <Animated.View style={[
            s.formPanel,
            { opacity: fadeIn, transform: [{ translateX: shakeAnim }] },
        ]}>
            <View style={s.formTopRow}>
                <View style={[s.formAccentBar, { backgroundColor: colors.primary }]} />
                <Text style={s.formEyebrow}>PORTAIL D'ACCÈS</Text>
            </View>
            <Text style={s.formTitle}>Connexion</Text>
            <Text style={s.formSub}>Entrez vos identifiants pour accéder au tableau de bord</Text>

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
                        <Ionicons name="mail-outline" size={scaleSize(16)} color={focusedField === 'email' ? colors.primary : colors.textMuted} />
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
                        <Ionicons name="lock-closed-outline" size={scaleSize(16)} color={focusedField === 'password' ? colors.primary : colors.textMuted} />
                    </View>
                    <TextInput
                        ref={passwordRef}
                        style={[s.input, { color: colors.text }]}
                        placeholder="••••••••"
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
                        <Ionicons
                            name={form.secureText ? 'eye-off-outline' : 'eye-outline'}
                            size={scaleSize(16)}
                            color={colors.textMuted}
                        />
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

            <View style={s.formFooter}>
                <View style={s.footerDot} />
                <Text style={s.footerText}>Accès réservé aux utilisateurs autorisés</Text>
                <View style={s.footerDot} />
            </View>
        </Animated.View>
    );

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle={colors.statusBar} backgroundColor={colors.card} />

            {splitLayout ? (
                <View style={s.splitWrap}>
                    <View style={s.splitLeft}><HeroPanel /></View>
                    <ScrollView style={s.splitRight} contentContainerStyle={s.splitRightContent} keyboardShouldPersistTaps="handled">
                        <FormPanel />
                    </ScrollView>
                </View>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={s.scroll}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        <HeroPanel />
                        <View style={s.formBody}>
                            <FormPanel />
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet, SW, splitLayout) => {
    const PAD = scaleSize(isTablet ? 40 : 24);

    return StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },

        scroll: { flexGrow: 1 },

        splitWrap: { flex: 1, flexDirection: 'row' },
        splitLeft: { width: '42%' },
        splitRight: { flex: 1, backgroundColor: colors.background },
        splitRightContent: { flexGrow: 1, justifyContent: 'center', padding: scaleSize(48) },

        hero: {
            paddingTop: scaleSize(splitLayout ? 0 : isTablet ? 44 : 36),
            paddingBottom: scaleSize(splitLayout ? 0 : 28),
            paddingHorizontal: PAD,
            flex: splitLayout ? 1 : undefined,
            justifyContent: splitLayout ? 'center' : undefined,
            overflow: 'hidden',
        },

        geoDec1: {
            position: 'absolute', width: scaleSize(660), height: scaleSize(660),
            borderRadius: scaleSize(130), borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.07)',
            top: -scaleSize(80), right: -scaleSize(80),
        },
        geoDec2: {
            position: 'absolute', width: scaleSize(160), height: scaleSize(160),
            borderRadius: scaleSize(80), backgroundColor: 'rgba(255,255,255,0.05)',
            bottom: scaleSize(20), left: -scaleSize(60),
        },
        geoDec3: {
            position: 'absolute', width: scaleSize(80), height: scaleSize(80),
            borderRadius: scaleSize(40), borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.12)',
            bottom: scaleSize(60), right: scaleSize(20),
        },
        geoLine1: {
            position: 'absolute', width: scaleSize(120), height: 1,
            backgroundColor: 'rgba(255,255,255,0.1)',
            top: scaleSize(40), left: scaleSize(20),
            transform: [{ rotate: '30deg' }],
        },
        geoLine2: {
            position: 'absolute', width: scaleSize(80), height: 1,
            backgroundColor: 'rgba(255,255,255,0.08)',
            bottom: scaleSize(80), right: scaleSize(40),
            transform: [{ rotate: '-20deg' }],
        },

        heroContent: { gap: scaleSize(20) },

        logoRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(30) },
        logoBox: {
            width: scaleSize(90),
            height: scaleSize(90),
            borderRadius: scaleSize(22),
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
            justifyContent: 'center', alignItems: 'center',
        },
        logo: { width: scaleSize(64), height: scaleSize(64) },
        logoBranding: { gap: scaleSize(3) },
        appName: { fontSize: scaleFont(18), fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
        tagRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6) },
        tagDot: { width: scaleSize(5), height: scaleSize(5), borderRadius: scaleSize(3), backgroundColor: '#00C48C' },
        tagline: { fontSize: scaleFont(11), color: 'rgba(255,255,255,0.6)' },

        heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: scaleSize(4) },

        heroHeadWrap: { gap: scaleSize(12) },
        heroHead: {
            fontSize: scaleFont(32), fontWeight: '900', color: '#fff',
            lineHeight: scaleFont(38), letterSpacing: -0.8,
        },
        heroSub: { fontSize: scaleFont(13), color: 'rgba(255,255,255,0.55)', lineHeight: scaleFont(20) },

        statTiles: { flexDirection: 'row', gap: scaleSize(8) },
        statTile: {
            flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
            borderRadius: scaleSize(12), padding: scaleSize(12),
            borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
            gap: scaleSize(4),
        },
        statTileIcon: {
            width: scaleSize(28), height: scaleSize(28),
            borderRadius: scaleSize(8), justifyContent: 'center', alignItems: 'center',
            marginBottom: scaleSize(2),
        },
        statTileVal: { fontSize: scaleFont(18), fontWeight: '800', color: '#fff' },
        statTileLabel: { fontSize: scaleFont(9), color: 'rgba(255,255,255,0.5)', fontWeight: '500' },

        formBody: {
            flex: 1,
            justifyContent: 'center',
            backgroundColor: colors.background,
            paddingHorizontal: PAD,
            paddingVertical: scaleSize(24),
        },

        formPanel: { gap: 0, maxWidth: 400, width: '100%', alignSelf: 'center' },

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
        inputPre: {
            width: scaleSize(48), height: scaleSize(52),
            justifyContent: 'center', alignItems: 'center',
        },
        input: {
            flex: 1, fontSize: scaleFont(14),
            paddingRight: scaleSize(14), paddingVertical: scaleSize(14),
        },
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

        formFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: scaleSize(8) },
        footerDot: { width: scaleSize(4), height: scaleSize(4), borderRadius: scaleSize(2), backgroundColor: colors.border },
        footerText: { fontSize: scaleFont(11), color: colors.textMuted },
    });
};

export default LoginScreen;
