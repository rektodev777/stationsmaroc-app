import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { useAppTheme, scaleSize, scaleFont, isTablet, isLargeTablet } from '../../theme/theme';

const BarChartCard = ({ title, data, data2, data3, color = '#0095FF', color2 = '#FF6B6B', color3, height = 200, showLegend = false, legendLabels, yAxisSuffix = '', formatTooltip }) => {
  const { colors } = useAppTheme();
  const { width: SW } = useWindowDimensions();

  const padH = scaleSize(isLargeTablet ? 28 : isTablet ? 24 : 16);
  const chartWidth = SW - padH * 2 - scaleSize(32);
  const chartH = scaleSize(isLargeTablet ? height * 1.2 : height);

  const series1 = data?.map(d => ({ ...d, frontColor: d.frontColor || color })) || [];

  const series2 = data2?.map(d => ({ ...d, frontColor: d.frontColor || color2 }));

  const getFormattedData = (arr) =>
    arr?.map(d => ({
      ...d,
      label: typeof d.label === 'string' && d.label.length > 8 ? d.label.slice(0, 7) + '..' : d.label,
    })) || [];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginHorizontal: padH }]}>
      <Text style={[styles.title, { color: colors.text, fontSize: scaleFont(isTablet ? 17 : 15) }]}>{title}</Text>
      <View style={styles.chartWrap}>
        <BarChart
          data={getFormattedData(series1)}
          data2={series2 ? getFormattedData(series2) : undefined}
          data3={data3 ? getFormattedData(data3) : undefined}
          width={Math.min(chartWidth, 600)}
          height={chartH}
          barWidth={scaleSize(18)}
          spacing={scaleSize(isTablet ? 16 : 12)}
          initialSpacing={scaleSize(10)}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor={colors.border}
          yAxisTextStyle={{ color: colors.textMuted, fontSize: scaleFont(10) }}
          xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: scaleFont(9), fontWeight: '500' }}
          noOfSections={4}
          yAxisSuffix={yAxisSuffix}
          isAnimated
          barBorderRadius={scaleSize(3)}
          showGradient
        />
      </View>
      {showLegend && legendLabels && (
        <View style={styles.legend}>
          {legendLabels.map((label, i) => (
            <View key={i} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: [color, color2, color3 || '#536DFE'][i] || '#536DFE' }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary, fontSize: scaleFont(isTablet ? 13 : 12) }]}>{label}</Text>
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
    marginTop: scaleSize(12), gap: scaleSize(16),
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6) },
  legendDot: { width: scaleSize(10), height: scaleSize(10), borderRadius: scaleSize(5) },
  legendText: { fontWeight: '500' },
});

export default BarChartCard;
