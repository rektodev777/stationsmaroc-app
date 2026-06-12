import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { useAppTheme, scaleSize, scaleFont, isTablet, isLargeTablet } from '../../theme/theme';

const PieChartCard = ({ title, data, donut = true, radius, showLegend = true }) => {
  const { colors } = useAppTheme();
  const { width: SW } = useWindowDimensions();

  const padH = scaleSize(isLargeTablet ? 28 : isTablet ? 24 : 16);
  const usableW = SW - padH * 2 - scaleSize(32);
  const chartRadius = radius || scaleSize(isLargeTablet ? 120 : isTablet ? 100 : 80);

  const total = data?.reduce((sum, d) => sum + (d.value || 0), 0) || 1;

  const chartData = data?.map(d => ({
    ...d,
    text: d.text || (total > 0 ? Math.round((d.value / total) * 100) + '%' : '0%'),
    textColor: colors.text,
    fontWeight: '700',
    fontSize: scaleFont(isTablet ? 13 : 11),
  })) || [];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginHorizontal: padH }]}>
      <Text style={[styles.title, { color: colors.text, fontSize: scaleFont(isTablet ? 17 : 15) }]}>{title}</Text>
      <View style={styles.chartWrap}>
        <PieChart
          data={chartData}
          donut={donut}
          radius={chartRadius}
          innerRadius={donut ? scaleSize(isTablet ? 60 : 45) : 0}
          innerCircleColor={colors.card}
          showText
          textColor={colors.text}
          fontWeight="700"
          fontSize={scaleFont(isTablet ? 13 : 11)}
          showTextBackground
          textBackgroundColor={colors.card}
          textBackgroundRadius={scaleSize(8)}
          focusOnPress
          labelsPosition="outward"
        />
      </View>
      {showLegend && (
        <View style={styles.legend}>
          {data?.map((d, i) => (
            <View key={i} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: d.color || '#ccc' }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary, fontSize: scaleFont(isTablet ? 13 : 11) }]} numberOfLines={1}>
                {d.label || d.text} ({d.value})
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: scaleSize(16),
    borderRadius: scaleSize(14),
    borderWidth: 1,
    padding: scaleSize(16),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  title: { fontWeight: '700', marginBottom: scaleSize(16) },
  chartWrap: { alignItems: 'center' },
  legend: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    marginTop: scaleSize(12), gap: scaleSize(12),
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6), maxWidth: '45%' },
  legendDot: { width: scaleSize(10), height: scaleSize(10), borderRadius: scaleSize(5) },
  legendText: { fontWeight: '500', flexShrink: 1 },
});

export default PieChartCard;
