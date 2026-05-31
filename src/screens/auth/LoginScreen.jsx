import React, { useState, useCallback, useRef } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, ActivityIndicator,
    StatusBar, Keyboard, StyleSheet, Animated,
    Image, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loginUser } from '../../services/authService';
import { useAppTheme } from '../../theme/theme';
import { img } from '../../constants';
import GradientView from '../../components/GradientView';

const LoginScreen = () => {
    const navigation = useNavigation();
    const { colors, scaleSize, scaleFont, isTablet } = useAppTheme();

    const [form, setForm] = useState({ email: '', password: '', secureText: true });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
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
            const { user } = await loginUser(form.email, form.password);
            navigation.replace('Home', { user });
        } catch (err) { setError(err.message); shake(); }
        finally { setLoading(false); }
    };

    const set = useCallback((field, value) => {
        setForm(p => ({ ...p, [field]: value }));
        if (error) setError('');
    }, [error]);

    const s = makeStyles(colors, scaleSize, scaleFont, isTablet);
    const cardMaxWidth = isTablet ? scaleSize(500) : undefined;

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="light-content" backgroundColor={colors.primaryDark} />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

                    {/* ── Hero ── */}
                    <GradientView colors={[colors.heroBase, colors.heroDark]} style={s.hero}>
                        <View style={s.heroDec1} />
                        <View style={s.heroDec2} />
                        <View style={s.logoWrap}>
                            <View style={s.logoBox}>
                                <Image source={img.logo} style={s.logo} resizeMode="contain" />
                            </View>
                            <Text style={s.appName}>StationsMaroc</Text>
                            <Text style={s.tagline}>Gestion de stations-service</Text>
                        </View>
                    </GradientView>

                    {/* ── Form ── */}
                    <View style={s.body}>
                        <Animated.View style={[s.card, cardMaxWidth ? { maxWidth: cardMaxWidth, alignSelf: 'center', width: '100%' } : {}, { transform: [{ translateX: shakeAnim }] }]}>
                            <Text style={s.cardTitle}>Connexion</Text>
                            <Text style={s.cardSub}>Entrez vos identifiants pour continuer</Text>

                            {!!error && (
                                <View style={s.errBox}>
                                    <Ionicons name="alert-circle-outline" size={scaleSize(16)} color={colors.danger} />
                                    <Text style={s.errText}>{error}</Text>
                                </View>
                            )}

                            {/* Email */}
                            <Text style={s.label}>Adresse email</Text>
                            <View style={s.inputRow}>
                                <View style={s.inputIcon}><Ionicons name="mail-outline" size={scaleSize(17)} color={colors.primary} /></View>
                                <TextInput
                                    style={[s.input, { color: colors.text }]}
                                    placeholder="votre@email.com" placeholderTextColor={colors.textMuted}
                                    keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                                    returnKeyType="next" value={form.email}
                                    onChangeText={v => set('email', v)}
                                    onSubmitEditing={() => passwordRef.current?.focus()}
                                />
                            </View>

                            {/* Password */}
                            <Text style={s.label}>Mot de passe</Text>
                            <View style={s.inputRow}>
                                <View style={s.inputIcon}><Ionicons name="lock-closed-outline" size={scaleSize(17)} color={colors.primary} /></View>
                                <TextInput
                                    ref={passwordRef}
                                    style={[s.input, { color: colors.text }]}
                                    placeholder="••••••••" placeholderTextColor={colors.textMuted}
                                    secureTextEntry={form.secureText} returnKeyType="done"
                                    value={form.password} onChangeText={v => set('password', v)}
                                    onSubmitEditing={handleLogin}
                                />
                                <TouchableOpacity onPress={() => set('secureText', !form.secureText)} style={s.eye}>
                                    <Ionicons name={form.secureText ? 'eye-off-outline' : 'eye-outline'} size={scaleSize(17)} color={colors.textMuted} />
                                </TouchableOpacity>
                            </View>

                            {/* Submit */}
                            <TouchableOpacity style={[s.btn, loading && { opacity: 0.7 }]} onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
                                {loading ? <ActivityIndicator color="#fff" /> : (
                                    <View style={s.btnRow}>
                                        <Text style={s.btnText}>Se connecter</Text>
                                        <Ionicons name="arrow-forward" size={scaleSize(17)} color="#fff" />
                                    </View>
                                )}
                            </TouchableOpacity>
                        </Animated.View>

                        {/* <Text style={s.version}>v1.0.9</Text> */}
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, isTablet) => StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.heroBase },
    scroll: { flexGrow: 1 },

    // Hero
    hero: { paddingTop: scaleSize(isTablet ? 64 : 52), paddingBottom: scaleSize(44), alignItems: 'center', overflow: 'hidden' },
    heroDec1: { position: 'absolute', width: scaleSize(220), height: scaleSize(220), borderRadius: scaleSize(110), backgroundColor: 'rgba(255,255,255,0.06)', top: -scaleSize(70), right: -scaleSize(55) },
    heroDec2: { position: 'absolute', width: scaleSize(140), height: scaleSize(140), borderRadius: scaleSize(70), backgroundColor: 'rgba(255,255,255,0.04)', bottom: -scaleSize(40), left: -scaleSize(40) },
    logoWrap: { alignItems: 'center' },
    logoBox: { width: scaleSize(82), height: scaleSize(82), borderRadius: scaleSize(22), backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', marginBottom: scaleSize(14) },
    logo: { width: scaleSize(56), height: scaleSize(56) },
    appName: { fontSize: scaleFont(26), fontWeight: '800', color: '#fff', letterSpacing: -0.4 },
    tagline: { fontSize: scaleFont(13), color: 'rgba(255,255,255,0.65)', marginTop: scaleSize(5) },

    // Form area
    body: { flex: 1, backgroundColor: colors.background, paddingHorizontal: scaleSize(isTablet ? 48 : 20), paddingTop: scaleSize(24), paddingBottom: scaleSize(32) },
    card: { backgroundColor: colors.card, borderRadius: scaleSize(18), padding: scaleSize(isTablet ? 36 : 24), borderWidth: 1, borderColor: colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 16, elevation: 4 },
    cardTitle: { fontSize: scaleFont(20), fontWeight: '800', color: colors.text, marginBottom: scaleSize(3) },
    cardSub: { fontSize: scaleFont(13), color: colors.textMuted, marginBottom: scaleSize(20) },

    errBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.dangerSoft, borderRadius: scaleSize(10), padding: scaleSize(12), marginBottom: scaleSize(14), borderLeftWidth: 3, borderLeftColor: colors.danger, gap: scaleSize(8) },
    errText: { flex: 1, fontSize: scaleFont(13), color: colors.danger, fontWeight: '500' },

    label: { fontSize: scaleFont(13), fontWeight: '600', color: colors.textSecondary, marginBottom: scaleSize(7) },
    inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputBg, borderRadius: scaleSize(12), borderWidth: 1, borderColor: colors.border, marginBottom: scaleSize(14), overflow: 'hidden' },
    inputIcon: { width: scaleSize(46), height: scaleSize(50), justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.border, backgroundColor: colors.primarySoft },
    input: { flex: 1, fontSize: scaleFont(14), paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(14) },
    eye: { padding: scaleSize(13) },

    btn: { backgroundColor: colors.primary, borderRadius: scaleSize(12), paddingVertical: scaleSize(15), alignItems: 'center', justifyContent: 'center', marginTop: scaleSize(6) },
    btnRow: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(8) },
    btnText: { color: '#fff', fontSize: scaleFont(15), fontWeight: '700', letterSpacing: 0.2 },
    version: { textAlign: 'center', color: colors.textMuted, fontSize: scaleFont(12), marginTop: scaleSize(20) },
});

export default LoginScreen;