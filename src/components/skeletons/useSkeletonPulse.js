import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

const useSkeletonPulse = () => {
    const opacity = useRef(new Animated.Value(0.62)).current;
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        let mounted = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then(enabled => { if (mounted) setReduceMotion(enabled); })
            .catch(() => undefined);
        const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);

        return () => {
            mounted = false;
            subscription.remove();
        };
    }, []);

    useEffect(() => {
        if (reduceMotion) {
            opacity.stopAnimation();
            opacity.setValue(0.72);
            return undefined;
        }

        const animation = Animated.loop(Animated.sequence([
            Animated.timing(opacity, { toValue: 0.9, duration: 900, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.58, duration: 900, useNativeDriver: true }),
        ]));
        animation.start();
        return () => animation.stop();
    }, [opacity, reduceMotion]);

    return opacity;
};

export default useSkeletonPulse;
