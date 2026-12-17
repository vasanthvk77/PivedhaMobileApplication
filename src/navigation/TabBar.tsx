import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Svg, { Path, Rect } from 'react-native-svg';
import { BookOpen, ClipboardCheck, House, LucideIcon, Sparkles, UserRound } from 'lucide-react-native';
import { useKeyboardOpen, useTabBarSpace } from '../components/ui';
import { colors, radius, size, space } from '../theme';

const ICONS: Record<string, LucideIcon> = { Home: House, Learn: BookOpen, Tests: ClipboardCheck, Assistant: Sparkles, Account: UserRound };
const H = size.tabBar;
const RAISE = size.tabRaise;
const ROUND = size.control;
const DOT = 6;
/** Room around the bar for its soft shadow. */
const PAD = 16;
/** Middle of the first and last tab, measured from the bar's ends, so the dip stays clear of the round corners. */
const EDGE = 54;
/** Middle of the round button, and of a resting icon, measured from the top of the bar. */
const ROUND_Y = ROUND / 2 - RAISE;
const ICON_Y = 28;

/** The dip: an even gap around the round button with soft shoulders. Drawn around x = 0. */
const DIP = ROUND / 2 + 5;
const HALF = DIP + 10;
const DIP_H = ROUND_Y + DIP + 2;
const ABOVE = 5;
const joinX = Math.sqrt(DIP * DIP - 36);
const joinY = ROUND_Y + 6;
const CURVE = `M${-HALF} 0C${-HALF + 6} 0 ${-joinX - 2} ${joinY - 8} ${-joinX} ${joinY}A${DIP} ${DIP} 0 0 0 ${joinX} ${joinY}C${joinX + 2} ${joinY - 8} ${HALF - 6} 0 ${HALF} 0`;

/** The dip, the round button and the dot all follow `pos`, so they always move together. */
export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const [w, setW] = useState(0);
  const pos = useRef(new Animated.Value(state.index)).current;
  const typing = useKeyboardOpen();
  const height = useTabBarSpace();
  const last = state.routes.length - 1;
  const step = (w - EDGE * 2) / last;

  useEffect(() => {
    Animated.spring(pos, { toValue: state.index, stiffness: 170, damping: 26, mass: 1, useNativeDriver: true }).start();
  }, [state.index, pos]);

  if (typing) return null;
  const slide = { transform: [{ translateX: pos.interpolate({ inputRange: [0, last], outputRange: [EDGE, w - EDGE] }) }] };
  /** `to` on tab i, easing back to `from` on its neighbours. */
  const on = (i: number, from: number, to: number) => pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [from, to, from], extrapolate: 'clamp' });

  return (
    <View style={[st.wrap, { height }]}>
      <View style={st.under} />
      <View style={st.bar} accessibilityRole="tablist" onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <>
            <View style={st.back}>
              <Svg width={w + PAD * 2} height={H + PAD * 2} viewBox={`${-PAD} ${-PAD} ${w + PAD * 2} ${H + PAD * 2}`}>
                {[14, 9, 5].map(b => <Rect key={b} x={0} y={3} width={w} height={H} rx={radius.xxl} fill="none" stroke={colors.primaryDark} strokeOpacity={0.035} strokeWidth={b} />)}
                <Rect x={0} y={0} width={w} height={H} rx={radius.xxl} fill={colors.card} stroke={colors.border} strokeWidth={1} />
              </Svg>
            </View>
            <Animated.View style={[st.dip, slide]}>
              <Svg width={HALF * 2} height={DIP_H + ABOVE} viewBox={`${-HALF} ${-ABOVE} ${HALF * 2} ${DIP_H + ABOVE}`}>
                <Path d={`${CURVE}V${-ABOVE}H${-HALF}Z`} fill={colors.bg} />
                <Path d={CURVE} fill="none" stroke={colors.border} strokeWidth={1} />
              </Svg>
            </Animated.View>
            <Animated.View style={[st.round, slide]} />
            <Animated.View style={[st.dot, slide]} />
            {state.routes.map((route, i) => {
              const Icon = ICONS[route.name];
              const focused = state.index === i;
              const middle = EDGE + step * i;
              const left = i === 0 ? 0 : middle - step / 2;
              const right = i === last ? w : middle + step / 2;
              const press = () => {
                const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigation.navigate(route.name, route.params);
              };
              return (
                <Pressable key={route.key} onPress={press} onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })} style={[st.tab, { left, width: right - left }]}
                  accessibilityRole="tab" accessibilityLabel={descriptors[route.key].options.title ?? route.name} accessibilityState={{ selected: focused }}>
                  <Animated.View style={[st.icon, { left: middle - left - size.iconLg / 2, transform: [{ translateY: on(i, 0, ROUND_Y - ICON_Y) }] }]}>
                    <Animated.View style={{ opacity: on(i, 1, 0) }}><Icon size={size.iconLg} color={colors.faint} /></Animated.View>
                    <Animated.View style={[StyleSheet.absoluteFill, { opacity: on(i, 0, 1) }]}><Icon size={size.iconLg} color={colors.white} /></Animated.View>
                  </Animated.View>
                </Pressable>
              );
            })}
          </>
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: RAISE, paddingHorizontal: space.lg, pointerEvents: 'box-none' },
  /** Hides page content scrolling through the gap below the bar. */
  under: { position: 'absolute', left: 0, right: 0, bottom: 0, top: RAISE + H / 2, backgroundColor: colors.bg },
  bar: { height: H },
  back: { position: 'absolute', left: -PAD, top: -PAD, pointerEvents: 'none' },
  dip: { position: 'absolute', left: -HALF, top: -ABOVE, pointerEvents: 'none' },
  round: { position: 'absolute', left: -ROUND / 2, top: -RAISE, width: ROUND, height: ROUND, borderRadius: radius.pill, backgroundColor: colors.primary, pointerEvents: 'none' },
  dot: { position: 'absolute', left: -DOT / 2, top: H - DOT - space.sm, width: DOT, height: DOT, borderRadius: radius.pill, backgroundColor: colors.primary, pointerEvents: 'none' },
  tab: { position: 'absolute', top: 0, height: H },
  icon: { position: 'absolute', top: ICON_Y - size.iconLg / 2, width: size.iconLg, height: size.iconLg },
});
