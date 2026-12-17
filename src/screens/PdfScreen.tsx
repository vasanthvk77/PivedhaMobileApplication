import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Pdf from 'react-native-pdf';
import { Failed, Header, Screen, Txt } from '../components/ui';
import { fileUrl } from '../config';
import { track } from '../lib/analytics';
import { useProtect } from '../protect';
import { ScreenProps } from '../navigation/types';
import { colors, space } from '../theme';

export function PdfScreen({ route }: ScreenProps<'Pdf'>) {
  const { title, url, trackPath, section } = route.params;
  useProtect(section);
  const [page, setPage] = useState({ n: 0, of: 0 });
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (trackPath) track('viewPdf', trackPath); }, [trackPath]);

  return (
    <Screen scroll={false} header={<Header title={title} right={page.of > 0 ? <Txt v="small" color={colors.muted} style={{ paddingRight: space.md }}>{page.n} / {page.of}</Txt> : null} />}>
      {failed ? <Failed message="The PDF could not be opened. Check your connection and try again." onRetry={() => setFailed(false)} /> : (
        <Pdf
          source={{ uri: fileUrl(url)!, cache: false }} trustAllCerts={false} fitPolicy={0} maxScale={5} spacing={8}
          style={{ flex: 1, backgroundColor: colors.track }}
          renderActivityIndicator={() => <View style={{ alignItems: 'center', gap: space.md }}><ActivityIndicator size="large" color={colors.primary} /><Txt v="note" color={colors.muted}>Opening PDF</Txt></View>}
          onLoadComplete={n => setPage({ n: 1, of: n })} onPageChanged={(n, of) => setPage({ n, of })} onError={() => setFailed(true)}
        />
      )}
    </Screen>
  );
}
