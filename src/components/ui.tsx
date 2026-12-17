import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, Keyboard, KeyboardAvoidingView, Modal, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text, TextInput,
  TextInputProps, TextProps, TextStyle, View, ViewStyle, useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { ChevronLeft, CloudOff, LucideIcon, X } from 'lucide-react-native';
import { colors, font, motion, plan, radius, shadow, size, space, text, tones, Tone } from '../theme';

// ---------------------------------------------------------------- text
const VARIANTS = {
  display: { fontFamily: font.bold, fontSize: text.display, lineHeight: 32 },
  title: { fontFamily: font.bold, fontSize: text.title, lineHeight: 24 },
  heading: { fontFamily: font.semibold, fontSize: text.body, lineHeight: 24 },
  label: { fontFamily: font.semibold, fontSize: text.label, lineHeight: 20 },
  body: { fontFamily: font.regular, fontSize: text.body, lineHeight: 24 },
  note: { fontFamily: font.regular, fontSize: text.label, lineHeight: 20 },
  small: { fontFamily: font.regular, fontSize: text.small, lineHeight: 16 },
  tiny: { fontFamily: font.medium, fontSize: text.small, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export function Txt({ v = 'body', color = colors.ink, style, ...p }: TextProps & { v?: keyof typeof VARIANTS; color?: string }) {
  return <Text maxFontSizeMultiplier={1.4} {...p} style={[VARIANTS[v], { color }, style]} />;
}

// ---------------------------------------------------------------- buttons
type BtnProps = {
  title: string; onPress: () => void; kind?: 'primary' | 'amber' | 'soft' | 'ghost' | 'danger' | 'black'; icon?: LucideIcon;
  loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
};
const BTN = {
  primary: [colors.primary, colors.white],
  amber: [colors.amber, colors.white],
  soft: [colors.primarySoft, colors.primary],
  ghost: ['transparent', colors.primary],
  danger: [colors.dangerSoft, colors.danger],
  black: [plan.button, colors.white],
} as const;
export function Btn({ title, onPress, kind = 'primary', icon: Icon, loading, disabled, style, small }: BtnProps) {
  const [bg, fg] = BTN[kind];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!off, busy: !!loading }} disabled={off} onPress={onPress}
      style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {Icon && <Icon size={small ? size.iconSm : size.iconMd} color={fg} />}
          <Txt v={small ? 'label' : 'heading'} color={fg}>{title}</Txt>
        </>
      )}
    </Pressable>
  );
}
export function IconBtn({ icon: Icon, label, onPress, color = colors.ink, bg = 'transparent', badge }: { icon: LucideIcon; label: string; onPress: () => void; color?: string; bg?: string; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.iconBtn, { backgroundColor: bg, opacity: pressed ? 0.6 : 1 }]}>
      <Icon size={size.iconMd} color={color} />
      {!!badge && <View style={s.badge}><Txt v="tiny" color={colors.white}>{badge > 9 ? '9+' : badge}</Txt></View>}
    </Pressable>
  );
}

// ---------------------------------------------------------------- surfaces
export function Card({ children, style, onPress, label }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
      {children}
    </Pressable>
  );
}
export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
        <Txt v="title" accessibilityRole="header">{title}</Txt>
        {action && <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button"><Txt v="label" color={colors.primary}>{action}</Txt></Pressable>}
      </View>
      {children}
    </View>
  );
}
export function Pill({ text, color = tones.indigo.fg, bg = tones.indigo.bg, icon: Icon }: { text: string; color?: string; bg?: string; icon?: LucideIcon }) {
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      {Icon && <Icon size={size.iconSm} color={color} />}
      <Txt v="tiny" color={color} numberOfLines={1}>{text}</Txt>
    </View>
  );
}

/** An icon on a coloured tile, as on the website's dashboard. `solid`: white icon on the strong colour. */
export function Tile({ icon: Icon, tone, solid, small }: { icon: LucideIcon; tone: Tone; solid?: boolean; small?: boolean }) {
  const d = small ? size.avatar : size.control;
  return (
    <View style={{ width: d, height: d, borderRadius: radius.lg, backgroundColor: solid ? tones[tone].solid : tones[tone].bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={small ? size.iconMd : size.iconLg} color={solid ? colors.white : tones[tone].fg} />
    </View>
  );
}

// ---------------------------------------------------------------- screen
export function Header({ title, right, onBack }: { title: string; right?: React.ReactNode; onBack?: () => void }) {
  const nav = useNavigation();
  return (
    <View style={s.header}>
      <IconBtn icon={ChevronLeft} label="Back" onPress={onBack || (() => nav.goBack())} />
      <Txt v="heading" numberOfLines={1} style={{ flex: 1 }} accessibilityRole="header">{title}</Txt>
      {right}
    </View>
  );
}
type ScreenProps = { children: React.ReactNode; header?: React.ReactNode; footer?: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; scroll?: boolean; tab?: boolean };
/** Height the floating tab bar takes at the bottom of a tab screen. It hides while the keyboard is open. */
export function useTabBarSpace() {
  const bottom = useSafeAreaInsets().bottom;
  return useKeyboardOpen() ? 0 : size.tabBar + size.tabRaise + Math.max(bottom, space.md);
}
/** `tab`: the floating tab bar covers the bottom of this screen, so its content ends above the bar. */
export function Screen({ children, header, footer, refreshing = false, onRefresh, scroll = true, tab }: ScreenProps) {
  const inset = useSafeAreaInsets();
  const bar = useTabBarSpace();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: tab ? bar + space.sm : (footer ? 0 : inset.bottom) + space.xl }}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} /> : undefined}>
          {children}
        </ScrollView>
      ) : <View style={{ flex: 1 }}>{children}</View>}
      {footer && <View style={[s.footer, { paddingBottom: Math.max(inset.bottom, space.md) }]}>{footer}</View>}
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------- states
export function Empty({ icon: Icon, title, text, action, onAction }: { icon: LucideIcon; title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Icon size={size.iconLg} color={tones.indigo.fg} /></View>
      <Txt v="heading" style={{ textAlign: 'center' }}>{title}</Txt>
      {!!text && <Txt v="note" color={colors.muted} style={{ textAlign: 'center', marginTop: space.sm }}>{text}</Txt>}
      {action && onAction && <Btn title={action} onPress={onAction} kind="soft" small style={{ marginTop: space.lg }} />}
    </View>
  );
}
export const Failed = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <Empty icon={CloudOff} title="That didn't load" text={message} action="Try again" onAction={onRetry} />
);
export function Bone({ h, w = '100%', r = radius.lg, style }: { h: number; w?: ViewStyle['width']; r?: number; style?: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, [o]);
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: colors.track, opacity: o }, style]} />;
}
export const Bones = ({ n = 5, h = 92 }: { n?: number; h?: number }) => (
  <View accessibilityLabel="Loading" style={{ gap: space.md }}>{Array.from({ length: n }, (_, i) => <Bone key={i} h={h} />)}</View>
);

// ---------------------------------------------------------------- progress
export function Bar({ value, color = tones.teal.solid, track = colors.track, h = 8 }: { value: number; color?: string; track?: string; h?: number }) {
  const w = useRef(new Animated.Value(0)).current;
  const v = Math.max(0, Math.min(100, value || 0));
  useEffect(() => {
    Animated.timing(w, { toValue: v, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [v, w]);
  return (
    <View style={{ height: h, borderRadius: h, backgroundColor: track, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ now: Math.round(v), min: 0, max: 100 }}>
      <Animated.View style={{ height: h, borderRadius: h, backgroundColor: color, width: w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}
export function Ring({ value, size = 84, stroke = 8, color = colors.amber, track = colors.track, children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
          {v > 0 && <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={[c, c]} strokeDashoffset={c * (1 - v / 100)} />}
        </Svg>
      </View>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- choices
export function Segments<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.segments} accessibilityRole="tablist">
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.segment, on && s.segmentOn]}>
            <Txt v="label" numberOfLines={1} color={on ? colors.white : colors.muted}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
export function Chips({ options, value, onChange, all = 'All', label = t => t }: { options: string[]; value: string; onChange: (v: string) => void; all?: string; label?: (v: string) => string }) {
  if (options.length < 2) return null;
  return (
    <ScrollView horizontal style={{ flexGrow: 0, flexShrink: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
      {['', ...options].map(o => {
        const on = o === value;
        return (
          <Pressable key={o || '_all'} onPress={() => onChange(o)} accessibilityRole="button" accessibilityState={{ selected: on }} hitSlop={8} style={[s.chip, on && s.chipOn]}>
            <Txt v="label" color={on ? colors.white : colors.muted}>{o ? label(o) : all}</Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---------------------------------------------------------------- input
export function Field({ label, error, style, ...p }: TextInputProps & { label: string; error?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: space.lg }}>
      <Txt v="label" style={{ marginBottom: space.xs }}>{label}</Txt>
      <TextInput
        accessibilityLabel={label} placeholderTextColor={colors.faint} maxFontSizeMultiplier={1.4} {...p}
        onFocus={e => { setFocus(true); p.onFocus?.(e); }} onBlur={e => { setFocus(false); p.onBlur?.(e); }}
        style={[s.input, focus && { borderColor: colors.primary }, !!error && { borderColor: colors.danger }, p.editable === false && { backgroundColor: colors.track, color: colors.muted }, p.multiline && { height: 96, textAlignVertical: 'top', paddingTop: space.md }, style]}
      />
      {!!error && <Txt v="small" color={colors.danger} style={{ marginTop: space.xs }}>{error}</Txt>}
    </View>
  );
}
/** Keeps fields above the keyboard. Padding on Android too: edge-to-edge windows no longer resize for the keyboard. */
export const KeyboardSafe = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => (
  <KeyboardAvoidingView behavior="padding" style={[{ flex: 1 }, style]}>{children}</KeyboardAvoidingView>
);
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setOpen(true)), Keyboard.addListener('keyboardDidHide', () => setOpen(false))];
    return () => subs.forEach(x => x.remove());
  }, []);
  return open;
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const inset = useSafeAreaInsets();
  const t = useRef(new Animated.Value(0)).current;
  const { height } = useWindowDimensions();
  // stays on screen until it has finished sliding away
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) setShown(true);
    const run = Animated.timing(t, { toValue: open ? 1 : 0, duration: motion.popupMs, easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic), useNativeDriver: true });
    run.start(({ finished }) => { if (finished && !open) setShown(false); });
    return () => run.stop();
  }, [open, t]);
  return (
    <Modal visible={open || shown} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardSafe>
      <Animated.View style={[s.scrim, { opacity: t }]}><Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" /></Animated.View>
      <Animated.View style={[s.sheet, { paddingBottom: inset.bottom + space.lg, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }]}>
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
          <Txt v="title" style={{ flex: 1 }}>{title}</Txt>
          <IconBtn icon={X} label="Close" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </Animated.View>
      </KeyboardSafe>
    </Modal>
  );
}

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { minHeight: size.control, paddingHorizontal: space.lg, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  btnSmall: { minHeight: size.controlSmall, paddingHorizontal: space.lg },
  iconBtn: { width: size.touch, height: size.touch, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, right: 3, minWidth: 16, height: 16, borderRadius: radius.pill, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colors.border, ...shadow },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radius.pill, alignSelf: 'flex-start' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, minHeight: size.row, gap: space.xs },
  footer: { paddingHorizontal: space.lg, paddingTop: space.md, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  empty: { alignItems: 'center', paddingVertical: space.xxxl, paddingHorizontal: space.xl },
  emptyIcon: { width: size.avatarLg, height: size.avatarLg, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  segments: { flexDirection: 'row', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, padding: space.xs },
  segment: { flex: 1, minHeight: size.controlSmall, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  segmentOn: { backgroundColor: colors.primary },
  chip: { minHeight: size.chip, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  input: { minHeight: size.control, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: space.lg, fontFamily: font.regular, fontSize: text.body, color: colors.ink },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.scrim },
  sheet: { marginTop: 'auto', maxHeight: '88%', backgroundColor: colors.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingHorizontal: space.lg, paddingTop: space.lg },
});
