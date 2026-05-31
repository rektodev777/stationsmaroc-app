import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';

interface Props {
    colors: string[];
    style?: ViewStyle | ViewStyle[];
    children?: React.ReactNode;
}

const GradientView: React.FC<Props> = ({ colors, style, children }) => (
    <View style={[{ backgroundColor: colors[0], overflow: 'hidden' }, style]}>
        {colors.slice(1).map((c, i) => (
            <View key={i} style={[StyleSheet.absoluteFill, { backgroundColor: c, opacity: 0.6 - i * 0.1 }]} />
        ))}
        {children}
    </View>
);

export default GradientView;