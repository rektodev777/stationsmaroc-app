import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme, scaleSize, scaleFont } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { formatNumber } from '../i18n';
import { useTranslation } from 'react-i18next';

const BalanceCarousel = ({ bankBalance, cashBalance, visible = true, onCardPress }) => {
    const { colors, isTablet } = useAppTheme();
    const { language } = useLanguage();
    const { t } = useTranslation();
    const { width } = useWindowDimensions();
    const [activeCard, setActiveCard] = useState(0);
    const cardWidth = isTablet ? width * 0.42 : width * 0.76;
    const gap = scaleSize(12);
    const styles = useMemo(() => makeStyles(colors, scaleSize, scaleFont, cardWidth, isTablet), [colors, cardWidth, isTablet]);
    const total = (parseFloat(bankBalance) || 0) + (parseFloat(cashBalance) || 0);
    const cards = [
        { label: 'Bancaire', sub: 'Solde banque', value: bankBalance, icon: 'card-outline' },
        { label: 'Espèces', sub: 'Caisse', value: cashBalance, icon: 'cash-outline' },
        { label: 'Total', sub: 'Tous comptes', value: total, icon: 'wallet-outline' },
    ];

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap }}
            decelerationRate="fast"
            snapToInterval={cardWidth + gap}
            snapToAlignment="start"
            scrollEventThrottle={16}
            onScroll={event => setActiveCard(Math.round(event.nativeEvent.contentOffset.x / (cardWidth + gap)))}
        >
            {cards.map((card, index) => (
                <TouchableOpacity
                    key={card.label}
                    style={[styles.card, activeCard === index && styles.cardActive]}
                    onPress={() => onCardPress?.(card, index)}
                    activeOpacity={0.92}
                    accessibilityRole={onCardPress ? 'button' : undefined}
                    accessibilityLabel={`${t(card.label)}, ${visible ? formatNumber(card.value, language) + ' MAD' : t('montant masqué')}`}
                >
                    <LinearGradient
                        colors={[colors.heroBase, colors.heroDark]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFillObject}
                        pointerEvents="none"
                    />
                    <View style={styles.decorationTop} />
                    <View style={styles.decorationBottom} />
                    <View style={styles.cardTop}>
                        <View style={styles.iconWrap}>
                            <Ionicons name={card.icon} size={scaleSize(20)} color="#fff" />
                        </View>
                        <View style={styles.currencyBadge}><Text style={styles.currencyText}>MAD</Text></View>
                    </View>
                    <Text style={styles.subtitle}>{t(card.sub)}</Text>
                    <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
                        {visible ? formatNumber(card.value, language) : '••••••'}
                    </Text>
                    <View style={styles.cardBottom}>
                        <Text style={styles.name}>{t(card.label)}</Text>
                        <View style={styles.pagination}>
                            {cards.map((dot, dotIndex) => (
                                <View key={dot.label} style={[styles.dot, activeCard === dotIndex && styles.dotActive]} />
                            ))}
                        </View>
                    </View>
                </TouchableOpacity>
            ))}
        </ScrollView>
    );
};

const makeStyles = (colors, scaleSize, scaleFont, cardWidth, isTablet) => StyleSheet.create({
    card: {
        width: cardWidth,
        backgroundColor: colors.heroBase,
        borderRadius: scaleSize(20),
        padding: scaleSize(20),
        overflow: 'hidden',
        elevation: 2,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
    },
    cardActive: { elevation: 3 },
    decorationTop: {
        position: 'absolute', width: scaleSize(140), height: scaleSize(140),
        borderRadius: scaleSize(70), backgroundColor: 'rgba(255,255,255,0.08)',
        top: -scaleSize(40), right: -scaleSize(40),
    },
    decorationBottom: {
        position: 'absolute', width: scaleSize(90), height: scaleSize(90),
        borderRadius: scaleSize(45), backgroundColor: 'rgba(255,255,255,0.06)',
        bottom: -scaleSize(20), left: scaleSize(20),
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleSize(20) },
    iconWrap: { width: scaleSize(38), height: scaleSize(38), borderRadius: scaleSize(10), backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },
    currencyBadge: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(4) },
    currencyText: { fontSize: scaleFont(11), color: '#fff', fontWeight: '700', letterSpacing: 1 },
    subtitle: { fontSize: scaleFont(11), color: 'rgba(255,255,255,0.65)', marginBottom: scaleSize(4) },
    amount: { fontSize: scaleFont(isTablet ? 28 : 26), fontWeight: '800', color: '#fff', marginBottom: scaleSize(16) },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    name: { fontSize: scaleFont(14), color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
    pagination: { flexDirection: 'row', gap: scaleSize(5) },
    dot: { width: scaleSize(6), height: scaleSize(6), borderRadius: scaleSize(3), backgroundColor: 'rgba(255,255,255,0.35)' },
    dotActive: { backgroundColor: '#fff', width: scaleSize(16) },
});

export default BalanceCarousel;
