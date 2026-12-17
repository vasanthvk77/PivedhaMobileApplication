import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { dance } from '../theme';

/**
 * Dance, rest, dance again: times and size of the move come from `dance` in theme.ts.
 * Give the result to the style of every Animated.View that should move; they move together. `flip` makes one lean the other way.
 * It stops while another screen is open, and on phones where the student has turned animations off.
 */
export function useDance() {
  const t = useRef(new Animated.Value(0)).current;
  const focused = useIsFocused();
  const [still, setStill] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web') AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
  }, []);
  useEffect(() => {
    if (!focused || still) return;
    const run = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: dance.moveMs, easing: Easing.linear, useNativeDriver: true, isInteraction: false }),
      Animated.delay(dance.restMs),
    ]));
    run.start();
    return () => { run.stop(); t.setValue(0); };
  }, [focused, still, t]);

  // each swing: lean one way, then the other, with a small hop; first and last steps are the resting pose
  const steps = dance.swings * 2;
  const at = Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const lean = (sign: number) => at.map((_, i) => `${i === 0 || i === steps ? 0 : (i % 2 ? 1 : -1) * sign * dance.degrees}deg`);
  const hop = at.map((_, i) => (i % 2 ? -dance.hop : 0));
  return (flip = false) => ({
    transform: [
      { translateY: t.interpolate({ inputRange: at, outputRange: hop }) },
      { rotate: t.interpolate({ inputRange: at, outputRange: lean(flip ? -1 : 1) }) },
    ],
  });
}
