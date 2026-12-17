import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { fileUrl } from '../config';
import { coverUrls, rememberCover } from '../lib/covers';
import { classNo, titleCase } from '../lib/format';
import { colors, font, radius, subjectColor } from '../theme';
import { Txt } from './ui';

const SHORT: Record<string, string> = { mathematics: 'Maths', chemistry: 'Chem', 'social science': 'Social', 'computer science': 'Comp. Sci', 'physical education': 'PE' };
const shortName = (subject: string) => SHORT[titleCase(subject).toLowerCase()] || titleCase(subject);

/** The website's cover picture for this subject and class (or the book's own `image`). Until it loads, or when there is none, a small book drawn in the subject's colour. */
export function Cover({ subject, standard, image, locked, size = 56 }: { subject: string; standard?: string; image?: string | null; locked?: boolean; size?: number }) {
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ width: size, height: size * 1.28, borderRadius: size * 0.12, borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, backgroundColor: subjectColor(subject), overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: size * 0.11, backgroundColor: colors.coverSpine }} />
      <View style={{ flex: 1, paddingLeft: size * 0.19, paddingRight: size * 0.07, paddingVertical: size * 0.12, justifyContent: size < 48 ? 'center' : 'space-between' }}>
        <Txt color={colors.white} allowFontScaling={false} style={{ fontFamily: font.bold, fontSize: size * 0.34, lineHeight: size * 0.4 }}>{classNo(standard) || titleCase(subject).charAt(0)}</Txt>
        {size >= 48 && <Txt color={colors.white} allowFontScaling={false} numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: Math.max(9, size * 0.155), lineHeight: size * 0.22 }}>{shortName(subject)}</Txt>}
      </View>
      <Picture key={`${image}|${subject}|${standard}`} subject={subject} standard={standard} image={image} />
      {locked && (
        <View style={{ position: 'absolute', right: 4, top: 4, width: 20, height: 20, borderRadius: radius.pill, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center' }}>
          <Lock size={11} color={colors.white} />
        </View>
      )}
    </View>
  );
}

function Picture({ subject, standard, image }: { subject: string; standard?: string; image?: string | null }) {
  const { id, urls } = useMemo(() => {
    const own = fileUrl(image);
    const shared = coverUrls(subject || '', standard);
    return { id: shared.id, urls: own ? [own, ...shared.urls] : shared.urls };
  }, [subject, standard, image]);
  const [i, setI] = useState(0);
  if (i >= urls.length) return null;
  return (
    <Image source={{ uri: urls[i] }} resizeMode="cover" resizeMethod="resize" style={StyleSheet.absoluteFill}
      onError={() => setI(i + 1)} onLoad={() => { if (urls[i].includes('/cover-image/')) rememberCover(id, urls[i]); }} />
  );
}
