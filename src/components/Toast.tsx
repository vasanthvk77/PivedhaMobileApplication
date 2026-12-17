import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, CircleAlert, Info } from 'lucide-react-native';
import { useToast } from '../store/toast';
import { colors, radius, size, space } from '../theme';
import { Txt } from './ui';

const LOOK = { success: [CheckCircle2, colors.successOnDark], error: [CircleAlert, colors.dangerOnDark], info: [Info, colors.skyStrong] } as const;

export function Toast() {
  const { message, tone, id, hide } = useToast();
  const y = useRef(new Animated.Value(0)).current;
  const inset = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    y.setValue(0);
    Animated.spring(y, { toValue: 1, useNativeDriver: true, bounciness: 4 }).start();
    const t = setTimeout(hide, Math.max(3200, message.length * 65));
    return () => clearTimeout(t);
  }, [id, message, y, hide]);
  if (!message) return null;
  const [Icon, c] = LOOK[tone];
  return (
    <Animated.View accessibilityLiveRegion="polite" accessibilityRole="alert"
      style={[st.wrap, { top: inset.top + space.sm, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }]}>
      <Pressable onPress={hide} style={st.box}>
        <Icon size={size.iconMd} color={c} />
        <Txt color={colors.white} style={{ flex: 1 }}>{message}</Txt>
      </Pressable>
    </Animated.View>
  );
}
const st = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg },
  box: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.ink, elevation: 8 },
});
