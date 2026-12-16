import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, Keyboard, KeyboardAvoidingView, Modal, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text, TextInput,
  TextInputProps, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { ChevronLeft, CloudOff, LucideIcon, X } from 'lucide-react-native';
import { colors, font, radius, shadow, space } from '../theme';

// ---------------------------------------------------------------- text
const VARIANTS = {
  display: { fontFamily: font.bold, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: font.bold, fontSize: 20, lineHeight: 26 },
  heading: { fontFamily: font.semibold, fontSize: 17, lineHeight: 23 },
  label: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  tiny: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export function Txt({ v = 'body', color = colors.ink, style, ...p }: TextProps & { v?: keyof typeof VARIANTS; color?: string }) {
  return <Text maxFontSizeMultiplier={1.4} {...p} style={[VARIANTS[v], { color }, style]} />;
}

// ---------------------------------------------------------------- buttons
type BtnProps = {
  title: string; onPress: () => void; kind?: 'primary' | 'amber' | 'soft' | 'ghost' | 'danger'; icon?: LucideIcon;
  loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
};
const BTN = {
  primary: [colors.primary, colors.white],
  amber: [colors.amber, colors.white],
  soft: [colors.primarySoft, colors.primary],
  ghost: ['transparent', colors.primary],
  danger: [colors.dangerSoft, colors.danger],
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
          {Icon && <Icon size={small ? 16 : 19} color={fg} />}
          <Txt v="label" color={fg} style={small && { fontSize: 14 }}>{title}</Txt>
        </>
      )}
    </Pressable>
  );
}
export function IconBtn({ icon: Icon, label, onPress, color = colors.ink, bg = 'transparent', badge }: { icon: LucideIcon; label: string; onPress: () => void; color?: string; bg?: string; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.iconBtn, { backgroundColor: bg, opacity: pressed ? 0.6 : 1 }]}>
      <Icon size={22} color={color} />
      {!!badge && <View style={s.badge}><Txt v="tiny" color={colors.white} style={{ fontSize: 10, lineHeight: 13 }}>{badge > 9 ? '9+' : badge}</Txt></View>}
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
    <View style={{ marginTop: space.xxl }}>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
        <Txt v="heading" accessibilityRole="header">{title}</Txt>
        {action && <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button"><Txt v="label" color={colors.primary} style={{ fontSize: 14 }}>{action}</Txt></Pressable>}
      </View>
      {children}
    </View>
  );
}
export function Pill({ text, color = colors.primary, bg = colors.primarySoft, icon: Icon }: { text: string; color?: string; bg?: string; icon?: LucideIcon }) {
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      {Icon && <Icon size={13} color={color} />}
      <Txt v="tiny" color={color} numberOfLines={1}>{text}</Txt>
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
/** `tab`: the screen sits above the tab bar, which already covers the bottom inset. */
export function Screen({ children, header, footer, refreshing = false, onRefresh, scroll = true, tab }: ScreenProps) {
  const inset = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: (footer || tab ? 0 : inset.bottom) + space.xxl }}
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
      <View style={s.emptyIcon}><Icon size={28} color={colors.primary} /></View>
      <Txt v="heading" style={{ textAlign: 'center' }}>{title}</Txt>
      {!!text && <Txt color={colors.muted} style={{ textAlign: 'center', marginTop: 6 }}>{text}</Txt>}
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
export function Bar({ value, color = colors.primary, track = colors.track, h = 8 }: { value: number; color?: string; track?: string; h?: number }) {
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
            <Txt v="label" numberOfLines={1} color={on ? colors.primary : colors.muted} style={{ fontSize: 14 }}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
export function Chips({ options, value, onChange, all = 'All', label = t => t }: { options: string[]; value: string; onChange: (v: string) => void; all?: string; label?: (v: string) => string }) {
  if (options.length < 2) return null;
  return (
    <ScrollView horizontal style={{ flexGrow: 0, flexShrink: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl, paddingVertical: 6 }}>
      {['', ...options].map(o => {
        const on = o === value;
        return (
          <Pressable key={o || '_all'} onPress={() => onChange(o)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.chip, on && s.chipOn]}>
            <Txt v="label" color={on ? colors.white : colors.muted} style={{ fontSize: 14 }}>{o ? label(o) : all}</Txt>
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
      <Txt v="label" style={{ fontSize: 14, marginBottom: 6 }}>{label}</Txt>
      <TextInput
        accessibilityLabel={label} placeholderTextColor={colors.faint} maxFontSizeMultiplier={1.4} {...p}
        onFocus={e => { setFocus(true); p.onFocus?.(e); }} onBlur={e => { setFocus(false); p.onBlur?.(e); }}
        style={[s.input, focus && { borderColor: colors.primary }, !!error && { borderColor: colors.danger }, p.editable === false && { backgroundColor: colors.track, color: colors.muted }, p.multiline && { height: 110, textAlignVertical: 'top', paddingTop: 12 }, style]}
      />
      {!!error && <Txt v="small" color={colors.danger} style={{ marginTop: 4 }}>{error}</Txt>}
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
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardSafe>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[s.sheet, { paddingBottom: inset.bottom + space.xl }]}>
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
          <Txt v="title" style={{ flex: 1 }}>{title}</Txt>
          <IconBtn icon={X} label="Close" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </View>
      </KeyboardSafe>
    </Modal>
  );
}

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { minHeight: 52, paddingHorizontal: space.xl, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnSmall: { minHeight: 42, paddingHorizontal: space.lg },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, right: 3, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colors.border, ...shadow },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, minHeight: 56, gap: 2 },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  empty: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: space.xxl },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  segments: { flexDirection: 'row', backgroundColor: colors.track, borderRadius: radius.md, padding: 4 },
  segment: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segmentOn: { backgroundColor: colors.white, ...shadow },
  chip: { minHeight: 40, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: space.lg, fontFamily: font.regular, fontSize: 16, color: colors.ink },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(9,13,42,0.5)' },
  sheet: { marginTop: 'auto', maxHeight: '88%', backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: space.xl, paddingTop: space.lg },
});
