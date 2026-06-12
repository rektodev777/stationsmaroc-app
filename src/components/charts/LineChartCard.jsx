import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useAppTheme, scaleSize, scaleFont, isTablet, isLargeTablet } from '../../theme/theme';

const LineChartCard = ({
  title, data, data2, data3,
  color = '#0095FF', color2 = '#FF6B6B', color3 = '#FFB946',
  height = 200, showLegend = false, legendLabels,
  yAxisSuffix = '', formatTooltip,
  showDataPoints = true, curved = false,
}) => {
  const { colors } = useAppTheme();
  const { width: SW } = useWindowDimensions();

  const padH = scaleSize(isLargeTablet ? 28 : isTablet ? 24 : 16);
  const chartWidth = SW - padH * 2 - scaleSize(32);
  const chartH = scaleSize(isLargeTablet ? height * 1.2 : height);

  const formatData = (arr, lineColor) =>
    arr?.map(d => ({
      ...d,
      label: typeof d.label === 'string' && d.label.length > 10 ? d.label.slice(0, 8) + '..' : d.label,
      dataPointColor: lineColor,
      textColor: colors.textMuted,
      dataPointText: d.showDataText !== false && showDataPoints ? d.label : undefined,
    })) || [];

  const series1 = formatData(data, color);
  const series2 = data2 ? formatData(data2, color2) : undefined;
  const series3 = data3 ? formatData(data3, color3) : undefined;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginHorizontal: padH }]}>
      <Text style={[styles.title, { color: colors.text, fontSize: scaleFont(isTablet ? 17 : 15) }]}>{title}</Text>
      <View style={styles.chartWrap}>
        <LineChart
          data={series1}
          data2={series2}
          data3={series3}
          width={Math.min(chartWidth, 600)}
          height={chartH}
          thickness={2.5}
          color={color}
          color2={color2}
          color3={color3}
          showVerticalLines={false}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor={colors.border}
          yAxisTextStyle={{ color: colors.textMuted, fontSize: scaleFont(10) }}
          xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: scaleFont(9), fontWeight: '500' }}
          dataPointsColor={color}
          dataPointsColor2={color2}
          dataPointsColor3={color3}
          showDataPoints={showDataPoints}
          dataPointsHeight={scaleSize(5)}
          dataPointsWidth={scaleSize(5)}
          noOfSections={4}
          yAxisSuffix={yAxisSuffix}
          isAnimated
          curved={curved}
          startFillColor={color + '20'}
          endFillColor={color + '05'}
          startFillColor2={color2 + '20'}
          endFillColor2={color2 + '05'}
          startFillColor3={color3 + '20'}
          endFillColor3={color3 + '05'}
          textColor={colors.textMuted}
          textFontSize={scaleFont(10)}
          dataPointsHeight2={scaleSize(5)}
          dataPointsWidth2={scaleSize(5)}
          dataPointsHeight3={scaleSize(5)}
          dataPointsWidth3={scaleSize(5)}
          pointerConfig={{
            pointerStripHeight: chartH - 20,
            pointerStripColor: colors.border,
            pointerStripWidth: 1,
            pointerColor: color,
            pointerColor2: color2,
            pointerColor3: color3,
            pointerRadius: scaleSize(6),
            pointerLabelWidth: scaleSize(80),
            pointerLabelHeight: scaleSize(40),
            activatePointersOnLongPress: true,
            autoAdjustPointerLabelPosition: true,
            pointerLabelComponent: items => (
              <View style={[styles.pointerLabel, { backgroundColor: colors.text }]}>
                {items.map((item, i) => (
                  <Text key={i} style={[styles.pointerText, { color: colors.card, fontSize: scaleFont(11) }]}>
                    {formatTooltip ? formatTooltip(item.value) : item.value}{yAxisSuffix}
                  </Text>
                ))}
              </View>
            ),
          }}
        />
      </View>
      {showLegend && legendLabels && (
        <View style={styles.legend}>
          {legendLabels.map((label, i) => (
            <View key={i} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: [color, color2, color3][i] || color }]} />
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
  pointerLabel: {
    borderRadius: scaleSize(8), paddingHorizontal: scaleSize(10),
    paddingVertical: scaleSize(6), alignItems: 'center',
  },
  pointerText: { fontWeight: '600', lineHeight: scaleFont(16) },
});

export default LineChartCard;
