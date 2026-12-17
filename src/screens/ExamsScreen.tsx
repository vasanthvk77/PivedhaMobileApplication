import React from 'react';
import { Linking, View } from 'react-native';
import { ChevronRight, ExternalLink, GraduationCap } from 'lucide-react-native';
import { Bones, Card, Empty, Failed, Header, Screen, Section, Txt, s } from '../components/ui';
import { apiGet, apiPost } from '../lib/api';
import { formatDate, titleCase } from '../lib/format';
import { useProtect } from '../protect';
import { useLoad } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { colors, size, space, tones } from '../theme';

export function ExamsScreen({ navigation }: ScreenProps<'Exams'>) {
  useProtect('exams');
  const { data, error, loading, refreshing, refresh, retry } = useLoad(async () => {
    const r = await apiGet('/api/examApi/fetchExams');
    return Object.entries(r?.data || r || {}).filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].length > 0);
  });
  return (
    <Screen header={<Header title="Entrance exams" />} refreshing={refreshing} onRefresh={refresh}>
      {loading ? <Bones n={6} h={60} /> : error && !data ? <Failed message={error} onRetry={retry} /> : !data?.length ? <Empty icon={GraduationCap} title="No exams listed" text="Please check back soon." /> : data.map(([category, exams]) => (
        <Section key={category} title={titleCase(category)}>
          <View style={{ gap: space.md }}>
            {exams.map(e => (
              <Card key={e} onPress={() => navigation.navigate('ExamDetail', { id: e })} style={[s.row, { gap: space.md }]} label={e}>
                <GraduationCap size={size.iconMd} color={tones.purple.fg} /><Txt v="label" style={{ flex: 1 }}>{e.replace(/-/g, ' ')}</Txt><ChevronRight size={size.iconMd} color={colors.faint} />
              </Card>
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}

/** Editor HTML -> plain paragraphs and bullets. */
const plain = (h?: string | null) => (h || '')
  .replace(/<li[^>]*>/gi, '\n• ').replace(/<(br|\/p|\/h\d|\/div|\/tr)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\n\s*\n+/g, '\n').trim();

export function ExamDetailScreen({ route }: ScreenProps<'ExamDetail'>) {
  const { id } = route.params;
  useProtect('exams');
  const { data: x, error, loading, refreshing, refresh, retry } = useLoad<any>(async () => {
    const r = await apiPost('/api/examApi/getByIdentifier', { identifier: id });
    if (!r?.success) throw new Error(r?.message || 'This exam is no longer listed.');
    return r;
  }, id);
  const dates = Object.entries(x?.importantDates?.[0] || {}).filter(([, v]) => v);
  return (
    <Screen header={<Header title={id.replace(/-/g, ' ')} />} refreshing={refreshing} onRefresh={refresh}>
      {loading && !x ? <Bones n={4} h={130} /> : !x ? <Failed message={error || ''} onRetry={retry} /> : (
        <>
          {!!x.shortDescription && <Txt v="note" color={colors.muted}>{x.shortDescription}</Txt>}
          <Facts title="At a glance" rows={[...(x.frequency ? [['Held', x.frequency]] : []), ...(x.examHighlights || []).map((h: any) => [h.key, h.value])]} />
          <Facts title="Important dates" rows={dates.map(([k, v]) => [titleCase(k.replace(/([a-z])([A-Z])/g, '$1 $2')), formatDate(String(v)) || String(v)])} />
          <Facts title="Timings" rows={(x.examTimings || []).map((h: any) => [h.key, h.value])} />
          {!!plain(x.eligibility) && <Section title="Who can apply"><Card><Txt>{plain(x.eligibility)}</Txt></Card></Section>}
          {(x.otherInformations || []).map((o: any, i: number) => {
            const body = plain(o.content);
            return body ? <Section key={i} title={o.title || 'More'}><Card><Txt>{body}</Txt></Card></Section> : null;
          })}
          {!!x.quickLinks?.length && (
            <Section title="Links">
              <View style={{ gap: space.md }}>
                {x.quickLinks.filter((l: any) => /^https?:/i.test(l?.link || '')).map((l: any, i: number) => (
                  <Card key={i} onPress={() => Linking.openURL(l.link).catch(() => {})} style={[s.row, { gap: space.md }]}><ExternalLink size={size.iconMd} color={tones.blue.fg} /><Txt v="label" style={{ flex: 1 }}>{l.displayText || l.link}</Txt></Card>
                ))}
              </View>
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
const Facts = ({ title, rows }: { title: string; rows: string[][] }) => {
  const shown = rows.filter(r => r[0] && r[1]);
  return shown.length ? (
    <Section title={title}>
      <Card style={{ paddingVertical: space.xs }}>
        {shown.map(([k, v], i) => <View key={i} style={{ paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}><Txt v="small" color={colors.muted}>{k}</Txt><Txt v="label">{v}</Txt></View>)}
      </Card>
    </Section>
  ) : null;
};
