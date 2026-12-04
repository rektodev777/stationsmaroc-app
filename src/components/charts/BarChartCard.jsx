import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { useAppTheme, scaleSize, scaleFont } from '../../theme/theme';
import ChartCardFrame from './ChartCardFrame';

const BarChartCard = ({ title, data, data2, data3, color = '#0095FF', color2 = '#FF6B6B', color3, height = 200, showLegend = false, legendLabels, yAxisSuffix = '', formatTooltip }) => {
  const { colors } = useAppTheme();
  const { width: SW } = useWindowDimensions();

  const isWide = SW >= 768;
  const padH = scaleSize(isWide ? 24 : 16);
  const chartWidth = Math.max(scaleSize(220), SW - padH * 2 - scaleSize(28));
  const chartH = scaleSize(isWide ? height * 1.12 : height);

  const series1 = data?.map(d => ({ ...d, frontColor: d.frontColor || color })) || [];

  const series2 = data2?.map(d => ({ ...d, frontColor: d.frontColor || color2 }));

  const getFormattedData = (arr) =>
    arr?.map(d => ({
      ...d,
      label: typeof d.label === 'string' && d.label.length > 8 ? d.label.slice(0, 7) + '..' : d.label,
    })) || [];

  return (
    <ChartCardFrame title={title} icon="bar-chart-outline" marginHorizontal={padH}>
      <View style={[styles.chartWrap, { backgroundColor: colors.background }]}>
        <BarChart
          data={getFormattedData(series1)}
          data2={series2 ? getFormattedData(series2) : undefined}
          data3={data3 ? getFormattedData(data3) : undefined}
          width={Math.min(chartWidth, 600)}
          height={chartH}
          barWidth={scaleSize(isWide ? 20 : 16)}
          spacing={scaleSize(isWide ? 16 : 10)}
          initialSpacing={scaleSize(10)}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor={colors.border}
          yAxisTextStyle={{ color: colors.textMuted, fontSize: scaleFont(10) }}
          xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: scaleFont(9), fontWeight: '600' }}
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
              <Text style={[styles.legendText, { color: colors.textSecondary, fontSize: scaleFont(isWide ? 13 : 11) }]} numberOfLines={2}>{label}</Text>
            </View>
          ))}
        </View>
      )}
    </ChartCardFrame>
  );
};

const styles = StyleSheet.create({
  chartWrap: { alignItems: 'center', borderRadius: scaleSize(12), paddingVertical: scaleSize(6), overflow: 'hidden' },
  legend: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    marginTop: scaleSize(12), gap: scaleSize(10),
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: scaleSize(6), backgroundColor: 'transparent', maxWidth: '48%' },
  legendDot: { width: scaleSize(8), height: scaleSize(8), borderRadius: scaleSize(4) },
  legendText: { fontWeight: '600', flexShrink: 1 },
});

export default BarChartCard;
