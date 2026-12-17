import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { MONTHS } from '../lib/format';
import { colors, radius, size, space, tones } from '../theme';
import { Btn, IconBtn, Sheet, Txt, s } from './ui';

export type Range = { from: Date; to: Date };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const two = (n: number) => String(n).padStart(2, '0');
/** 2026-12-01, in the phone's own time */
export const isoDay = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const dayText = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const rangeText = (r: Range) => (isoDay(r.from) === isoDay(r.to) ? dayText(r.from) : `${dayText(r.from)} to ${dayText(r.to)}`);

/** Pick a first and a last day. Days to come can't be picked. */
export function DateRangeSheet({ open, value, onClose, onApply }: { open: boolean; value: Range | null; onClose: () => void; onApply: (r: Range) => void }) {
  const [month, setMonth] = useState(new Date());
  const [from, setFrom] = useState<Date | null>(null);
  const [to, setTo] = useState<Date | null>(null);
  useEffect(() => {
    if (!open) return;
    setFrom(value?.from || null); setTo(value?.to || null); setMonth(value?.to || new Date());
  }, [open, value]);

  const today = new Date();
  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells: (Date | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1))];
  const latest = y === today.getFullYear() && m === today.getMonth();

  const pick = (d: Date) => {
    if (!from || to) { setFrom(d); setTo(null); } else if (d < from) { setFrom(d); setTo(from); } else setTo(d);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Custom dates">
      <Txt v="label" color={tones.amber.fg}>Select the From date and To date. The first date you tap is the From date, the second is the To date.</Txt>
      <Txt v="note" color={colors.muted} style={{ marginTop: space.sm }}>From: {from ? dayText(from) : 'not selected'}   To: {to ? dayText(to) : 'not selected'}</Txt>
      <View style={[s.row, st.month]}>
        <IconBtn icon={ChevronLeft} label="Previous month" onPress={() => setMonth(new Date(y, m - 1, 1))} />
        <Txt v="heading">{MONTHS[m]} {y}</Txt>
        <IconBtn icon={ChevronRight} label="Next month" color={latest ? colors.border : colors.ink} onPress={() => { if (!latest) setMonth(new Date(y, m + 1, 1)); }} />
      </View>
      <View style={st.grid}>
        {DAYS.map(d => <View key={d} style={st.cell}><Txt v="tiny" color={colors.muted} allowFontScaling={false}>{d}</Txt></View>)}
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={st.cell} />;
          const later = d > today;
          const first = !!from && isoDay(d) === isoDay(from);
          const last = !!to && isoDay(d) === isoDay(to);
          const inside = !!from && !!to && d >= from && d <= to;
          return (
            <Pressable key={i} disabled={later} onPress={() => pick(d)} accessibilityRole="button" accessibilityLabel={dayText(d)} accessibilityState={{ selected: first || last || inside, disabled: later }}
              style={[st.cell, inside && st.inside, inside && first && st.first, inside && last && st.last]}>
              <View style={[st.day, (first || last) && st.on]}>
                <Txt v="label" allowFontScaling={false} color={first || last ? colors.white : later ? colors.track : colors.ink}>{d.getDate()}</Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Btn title="Apply" disabled={!from || !to} onPress={() => { if (from && to) onApply({ from, to }); }} style={st.apply} />
    </Sheet>
  );
}

const st = StyleSheet.create({
  month: { justifyContent: 'space-between', marginTop: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: size.controlSmall, marginBottom: space.xs, alignItems: 'center', justifyContent: 'center' },
  inside: { backgroundColor: colors.primarySoft },
  first: { borderTopLeftRadius: radius.pill, borderBottomLeftRadius: radius.pill },
  last: { borderTopRightRadius: radius.pill, borderBottomRightRadius: radius.pill },
  day: { width: size.controlSmall, height: size.controlSmall, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.primary },
  apply: { marginTop: space.md },
});
