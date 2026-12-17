import React, { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Check, ChevronDown } from 'lucide-react-native';
import { font, plan, radius, size, space, text } from '../theme';
import { Txt, s } from './ui';

export type Accent = keyof typeof plan.accents;
type Row = { label?: string; value: string };
type Props = {
  accent: Accent; tag: string; name: string; price: string; was?: string; caption?: string; save?: string; description: string;
  /** the Buy button or the status pill */
  children: React.ReactNode;
  heading: string; rows: Row[];
};

/** The website's pricing card (Components/PricingCards.jsx): tag, name, price, button, and details behind the arrow. */
export function PricingCard({ accent, tag, name, price, was, caption, save, description, children, heading, rows }: Props) {
  const look = plan.accents[accent];
  const [open, setOpen] = useState(false);
  const turn = useRef(new Animated.Value(0)).current;
  const id = `tint${React.useId().replace(/\W/g, '')}`;
  const toggle = () => {
    Animated.timing(turn, { toValue: open ? 0 : 1, duration: 300, useNativeDriver: true }).start();
    setOpen(!open);
  };
  return (
    <View style={st.card}>
      <View style={st.tint}>
        <Svg width="100%" height="100%">
          <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={look.tint} /><Stop offset="0.4" stopColor={plan.card} /></LinearGradient></Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      <View style={[st.tag, { backgroundColor: look.tagBg }]}><Txt v="tiny" numberOfLines={1} color={look.tagText}>{tag}</Txt></View>
      <Txt accessibilityRole="header" numberOfLines={2} color={plan.ink} style={st.name}>{name}</Txt>
      <View style={[s.row, { marginTop: space.xs, alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.sm }]}>
        <Txt color={plan.ink} style={st.price}>{price}</Txt>
        {!!was && <Txt v="note" color={plan.faint} accessibilityLabel={`Usual price ${was}`} style={{ textDecorationLine: 'line-through' }}>{was}</Txt>}
      </View>
      <View style={st.caption}>
        {!!caption && <Txt v="small" color={plan.muted}>{caption}</Txt>}
        {!!save && <Txt v="tiny" color={plan.green}>Save {save}</Txt>}
      </View>
      <Txt v="small" numberOfLines={open ? undefined : 2} color={plan.body} style={st.about}>{description}</Txt>
      {children}
      {open && (
        <Animated.View style={{ opacity: turn }}>
          <View style={st.divider} />
          <Txt v="label" color={plan.ink} style={{ marginBottom: space.md }}>{heading}</Txt>
          <View style={{ gap: space.sm }}>
            {rows.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
                <Check size={size.iconSm} color={plan.body} />
                <Txt v="small" color={plan.body} style={{ flex: 1 }}>{!!r.label && <Txt v="tiny" color={plan.ink}>{r.label}: </Txt>}{r.value}</Txt>
              </View>
            ))}
          </View>
        </Animated.View>
      )}
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={open ? 'Hide details' : 'See details'} accessibilityState={{ expanded: open }} style={st.more}>
        <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}><ChevronDown size={size.iconLg} color={plan.muted} /></Animated.View>
      </Pressable>
    </View>
  );
}

/** Grey for a subscription's state, green for a plan already bought. */
export const StatusPill = ({ title, note, bought }: { title: string; note?: string; bought?: boolean }) => (
  <View style={[st.status, bought && st.bought]}>
    <Txt v={bought ? 'label' : 'tiny'} color={bought ? plan.green : plan.ink} style={{ textAlign: 'center' }}>{title}</Txt>
    {!!note && <Txt v="small" color={bought ? plan.green : plan.ink} style={{ textAlign: 'center' }}>{note}</Txt>}
  </View>
);

/** Two cards in each row. Opening one card's details does not stretch the card beside it. */
export function PlanGrid({ children }: { children: React.ReactNode }) {
  const cards = React.Children.toArray(children);
  return (
    <View style={{ gap: space.md }}>
      {cards.filter((_, i) => i % 2 === 0).map((card, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
          <View style={st.cell}>{card}</View>
          <View style={st.cell}>{cards[i * 2 + 1]}</View>
        </View>
      ))}
    </View>
  );
}

export const PlanHeading = ({ title, note }: { title: string; note: string }) => (
  <View style={{ marginBottom: space.lg }}>
    <Txt v="display" accessibilityRole="header" color={plan.ink} style={{ fontFamily: font.medium }}>{title}</Txt>
    <Txt v="note" color={plan.muted}>{note}</Txt>
  </View>
);

const st = StyleSheet.create({
  card: { borderRadius: radius.xxl, borderWidth: 1, borderColor: plan.border, backgroundColor: plan.card, padding: space.md, paddingBottom: 0, overflow: 'hidden' },
  tint: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  tag: { alignSelf: 'flex-start', borderRadius: radius.pill, maxWidth: '100%', paddingHorizontal: space.sm, paddingVertical: space.xs },
  name: { marginTop: space.md, minHeight: 48 },
  caption: { minHeight: 32 },
  about: { marginTop: space.sm, marginBottom: space.md, minHeight: 32 },
  cell: { flex: 1, minWidth: 0 },
  price: { fontSize: text.planPrice, lineHeight: 28 },
  divider: { height: 1, backgroundColor: plan.border, marginVertical: space.md },
  more: { alignSelf: 'center', width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
  status: { minHeight: size.control, borderRadius: radius.pill, backgroundColor: plan.pill, paddingHorizontal: space.sm, paddingVertical: space.xs, alignItems: 'center', justifyContent: 'center' },
  bought: { backgroundColor: plan.greenSoft, borderWidth: 1, borderColor: plan.greenBorder },
});
