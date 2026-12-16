import React from 'react';
import { View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { classNo, titleCase } from '../lib/format';
import { colors, font, subjectColor } from '../theme';
import { Txt } from './ui';

const SHORT: Record<string, string> = { mathematics: 'Maths', chemistry: 'Chem', 'social science': 'Social', 'computer science': 'Comp. Sci', 'physical education': 'PE' };
const shortName = (subject: string) => SHORT[titleCase(subject).toLowerCase()] || titleCase(subject);

/** A small book in the subject's colour, drawn in code so lists never wait for cover images. */
export function Cover({ subject, standard, locked, size = 56 }: { subject: string; standard?: string; locked?: boolean; size?: number }) {
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ width: size, height: size * 1.28, borderRadius: size * 0.12, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, backgroundColor: subjectColor(subject), overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: size * 0.11, backgroundColor: 'rgba(0,0,0,0.22)' }} />
      <View style={{ flex: 1, paddingLeft: size * 0.19, paddingRight: size * 0.07, paddingVertical: size * 0.12, justifyContent: size < 48 ? 'center' : 'space-between' }}>
        <Txt color={colors.white} allowFontScaling={false} style={{ fontFamily: font.bold, fontSize: size * 0.34, lineHeight: size * 0.4 }}>{classNo(standard) || titleCase(subject).charAt(0)}</Txt>
        {size >= 48 && <Txt color={colors.white} allowFontScaling={false} numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: Math.max(9, size * 0.155), lineHeight: size * 0.22 }}>{shortName(subject)}</Txt>}
      </View>
      {locked && (
        <View style={{ position: 'absolute', right: 5, top: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(9,13,42,0.6)', alignItems: 'center', justifyContent: 'center' }}>
          <Lock size={11} color={colors.white} />
        </View>
      )}
    </View>
  );
}
