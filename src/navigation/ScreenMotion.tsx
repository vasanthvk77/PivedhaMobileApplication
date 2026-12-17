import React, { useLayoutEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { motion } from '../theme';

/**
 * Browser only: the phone slides screens by itself, a browser shows them with no movement.
 * A newly opened screen slides in from the right, and one you come back to slides in from the left.
 */
export function ScreenMotion({ children }: { children: React.ReactNode }) {
  const focused = useIsFocused();
  const t = useRef(new Animated.Value(0)).current;
  const side = useRef(1);
  useLayoutEffect(() => {
    if (!focused) { side.current = -1; return; }
    t.setValue(0);
    const run = Animated.timing(t, { toValue: 1, duration: motion.screenMs, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [focused, t]);
  return (
    <Animated.View style={[st.fill, { opacity: t, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [motion.screenShift * side.current, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
const st = StyleSheet.create({ fill: { flex: 1 } });
