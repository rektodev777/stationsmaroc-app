import React, { useContext, createContext, useState, useCallback } from 'react';
import { useColorScheme, Dimensions, PixelRatio } from 'react-native';

const { width: W, height: H } = Dimensions.get('window');

// ── Responsive helpers ─────────────────────────────────────────────────────────
const BASE_WIDTH   = 390;
export const isTablet      = W >= 768;
export const isLargeTablet = W >= 1024;

export const scaleSize = (size: number) =>
    Math.round(PixelRatio.roundToNearestPixel(
        size * Math.min(W / BASE_WIDTH, isLargeTablet ? 1.55 : isTablet ? 1.38 : 1.15)
    ));

export const scaleFont = (size: number) =>
    Math.round(PixelRatio.roundToNearestPixel(
        size * Math.min(W / BASE_WIDTH, isLargeTablet ? 1.3 : isTablet ? 1.2 : 1.1)
    ));

export const cols     = isLargeTablet ? 4 : isTablet ? 3 : 2;
export const SCREEN_W = W;
export const SCREEN_H = H;

// ── Brand ─────────────────────────────────────────────────────────────────────
const BRAND      = '#155EEF';
const BRAND_DARK = '#0B3B82';

// ── Light ─────────────────────────────────────────────────────────────────────
const lightColors = {
    background:   '#F6F8FC',
    card:         '#FFFFFF',
    cardElevated: '#FBFDFF',
    primary:      BRAND,
    primarySoft:  '#EAF2FF',
    primaryDark:  BRAND_DARK,
    // Semantic — utilisés uniquement pour les montants débit/crédit
    success:      '#16A34A',
    successSoft:  '#F0FDF4',
    danger:       '#DC2626',
    dangerSoft:   '#FEF2F2',
    warning:      '#D97706',
    warningSoft:  '#FFFBEB',
    // Text
    text:         '#111827',
    textSecondary:'#4B5563',
    textMuted:    '#8A94A6',
    // UI
    border:       '#E5EAF3',
    borderStrong: '#CBD5E1',
    surface2:     '#F3F6FB',
    inputBg:      '#FFFFFF',
    divider:      '#E8EEF7',
    shadow:       '#111827',
    whiteColor:   '#FFFFFF',
    statusBar:    'dark-content' as const,
    // Hero gradient stops
    heroBase:     BRAND,
    heroDark:     BRAND_DARK,
};

// ── Dark ──────────────────────────────────────────────────────────────────────
const darkColors = {
    background:   '#090D14',
    card:         '#121823',
    cardElevated: '#192234',
    primary:      '#6BA6FF',
    primarySoft:  '#172A46',
    primaryDark:  '#0B1D40',
    success:      '#34D399',
    successSoft:  '#064E3B',
    danger:       '#F87171',
    dangerSoft:   '#450A0A',
    warning:      '#FCD34D',
    warningSoft:  '#451A03',
    text:         '#F0F6FC',
    textSecondary:'#CBD5E1',
    textMuted:    '#7D8798',
    border:       '#253044',
    borderStrong: '#36445C',
    surface2:     '#182133',
    inputBg:      '#151E2D',
    divider:      '#253044',
    shadow:       '#000000',
    whiteColor:   '#FFFFFF',
    statusBar:    'light-content' as const,
    heroBase:     '#1A3A7A',
    heroDark:     '#0A1A3A',
};

// ── Layout & Typography tokens ─────────────────────────────────────────────────
const layout = {
    spacing: { xs: scaleSize(4), sm: scaleSize(8), md: scaleSize(16), lg: scaleSize(24), xl: scaleSize(32), xxl: scaleSize(48) },
    radius:  { xs: scaleSize(4), sm: scaleSize(8), md: scaleSize(12), lg: scaleSize(16), xl: scaleSize(20), xxl: scaleSize(28), full: 9999 },
};
const typography = {
    fontSizes:   { h1: scaleFont(30), h2: scaleFont(22), h3: scaleFont(18), h4: scaleFont(16), body: scaleFont(14), sm: scaleFont(13), xs: scaleFont(11), xxs: scaleFont(10) },
    fontWeights: { regular: '400' as const, medium: '500' as const, semibold: '600' as const, bold: '700' as const, heavy: '800' as const },
};

const makeGlobalStyles = (colors: typeof lightColors) => ({
    container:  { flex: 1, backgroundColor: colors.background },
    card:       { backgroundColor: colors.card, borderRadius: layout.radius.md, borderWidth: 1, borderColor: colors.border },
    shadow:     { shadowColor: colors.shadow, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 14, elevation: 4 },
    input:      { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border, borderRadius: layout.radius.md, paddingHorizontal: scaleSize(14), paddingVertical: scaleSize(13), marginBottom: scaleSize(14), color: colors.text, fontSize: scaleFont(14) },
    button:     { backgroundColor: colors.primary, borderRadius: layout.radius.md, paddingVertical: scaleSize(14), alignItems: 'center' as const, justifyContent: 'center' as const },
    buttonText: { color: '#fff', fontSize: scaleFont(15), fontWeight: '600' as const, letterSpacing: 0.2 },
    listItem:   { flexDirection: 'row' as const, alignItems: 'center' as const, backgroundColor: colors.card, borderRadius: layout.radius.md, padding: scaleSize(14), marginBottom: scaleSize(8), borderWidth: 1, borderColor: colors.border },
    row:        { flexDirection: 'row' as const, alignItems: 'center' as const },
    center:     { justifyContent: 'center' as const, alignItems: 'center' as const },
});

export type AppColors = typeof lightColors;

type ThemeContextType = {
    colors: AppColors; globalStyles: ReturnType<typeof makeGlobalStyles>;
    layout: typeof layout; typography: typeof typography;
    isDarkMode: boolean; toggleTheme: () => void;
    scaleSize: (n: number) => number; scaleFont: (n: number) => number;
    isTablet: boolean; isLargeTablet: boolean; cols: number; SCREEN_W: number;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const systemScheme = useColorScheme();
    const [manualDark, setManualDark] = useState<boolean | null>(null);
    const isDarkMode   = manualDark !== null ? manualDark : systemScheme === 'dark';
    const colors       = isDarkMode ? darkColors : lightColors;
    const globalStyles = makeGlobalStyles(colors);
    const toggleTheme  = useCallback(() => setManualDark(p => p === null ? !isDarkMode : !p), [isDarkMode]);
    return (
        <ThemeContext.Provider value={{ colors, globalStyles, layout, typography, isDarkMode, toggleTheme, scaleSize, scaleFont, isTablet, isLargeTablet, cols, SCREEN_W }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useAppTheme = (): ThemeContextType => {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useAppTheme must be used inside ThemeProvider');
    return ctx;
};