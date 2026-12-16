import React from 'react';
import { View } from 'react-native';
import { colors, font } from '../theme';
import { Txt } from './ui';

export function Logo({ size = 48, name = true, light = true }: { size?: number; name?: boolean; light?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: size * 0.2 }}>
      <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
        <Txt allowFontScaling={false} color={colors.white} style={{ fontFamily: font.bold, fontSize: size * 0.62, lineHeight: size * 0.8 }}>π</Txt>
      </View>
      {name && <Txt allowFontScaling={false} color={light ? colors.white : colors.primary} style={{ fontFamily: font.bold, fontSize: size * 0.38, lineHeight: size * 0.5 }}>PiVedha</Txt>}
    </View>
  );
}
