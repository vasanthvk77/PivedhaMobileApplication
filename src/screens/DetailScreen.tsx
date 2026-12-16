import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronRight, FileText, Hourglass, Lock } from 'lucide-react-native';
import { Cover } from '../components/Cover';
import { Bone, Bones, Btn, Card, Empty, Failed, Header, Ring, Screen, Section, Txt, s } from '../components/ui';
import { track } from '../lib/analytics';
import { classLabel, titleCase } from '../lib/format';
import { KINDS, Topic, getResource, groupProgress, topicNumbers, trackedProgress } from '../lib/resources';
import { useLoad, useOnReturn } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { colors, font, space } from '../theme';

export function DetailScreen({ route, navigation }: ScreenProps<'Detail'>) {
  const { kind, id } = route.params;
  const k = KINDS[kind];
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoad(() => getResource(kind, id), kind + id);
  useEffect(() => { track('viewContent', `${k.webPath}/${id}`); }, [k, id]);
  useOnReturn(reload); // progress made in the reader

  if (!data) {
    return (
      <Screen header={<Header title={k.one} />}>
        {loading ? <View style={{ gap: space.lg }}><Bone h={130} /><Bones n={5} h={60} /></View> : <Failed message={error || ''} onRetry={retry} />}
      </Screen>
    );
  }

  const { item, topics: list, pairs, pairKind } = data;
  const topics = list?.topics || [];
  const open = list ? list.isEnabled : item.enabled;
  const progress = trackedProgress(topics);
  const numbers = topicNumbers(topics);
  const next = topics.find(t => t.tracked && !t.completed) || topics[0];
  const openPdf = () => navigation.navigate('Pdf', { title: item.title, url: item.pdf!, trackPath: `${k.pdfPath}/${id}` });
  const read = (t: Topic) => navigation.navigate('Reader', { kind, id, topicId: t.identifier });

  const footer = !open
    ? <Btn title="See plans" icon={Lock} kind="amber" onPress={() => navigation.navigate('Plans')} />
    : topics.length
      ? <Btn title={progress.done === 0 ? 'Start reading' : progress.done === progress.total ? 'Read again' : 'Continue reading'} onPress={() => read(next)} />
      : item.pdf ? <Btn title="Open PDF" icon={FileText} onPress={openPdf} /> : null;

  return (
    <Screen header={<Header title={k.one} />} footer={footer} refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'center' }}>
        <Cover subject={item.subject} standard={item.standard} locked={!open} size={92} />
        <View style={{ flex: 1 }}>
          <Txt v="title" accessibilityRole="header">{item.title}</Txt>
          <Txt color={colors.muted} style={{ marginTop: 4 }}>{[titleCase(item.subject), classLabel(item.standard)].filter(Boolean).join(' · ')}</Txt>
          <Txt v="small" color={colors.muted} style={{ marginTop: 2 }}>{[item.chapterName, item.year, item.pages && `${item.pages} pages`, item.author && `By ${item.author}`].filter(Boolean).join(' · ')}</Txt>
        </View>
      </View>
      {!!item.description && <Txt color={colors.muted} style={{ marginTop: space.lg }}>{item.description}</Txt>}

      {!open && (
        <Card style={[s.row, { gap: space.md, marginTop: space.xl, backgroundColor: colors.amberSoft, borderColor: '#F6D9AE' }]}>
          <Lock size={22} color="#8A4E00" />
          <Txt style={{ flex: 1 }}>{list?.message || `This is part of a paid plan. Subscribe to unlock ${k.label.toLowerCase()} for your class.`}</Txt>
        </Card>
      )}

      {open && topics.length > 0 && progress.total > 0 && (
        <Card style={[s.row, { gap: space.lg, marginTop: space.xl }]}>
          <Ring value={progress.percent} size={64} stroke={7}><Txt v="label" allowFontScaling={false}>{progress.percent}%</Txt></Ring>
          <View style={{ flex: 1 }}>
            <Txt v="label">{progress.done === progress.total ? 'All done. Well read!' : `${progress.done} of ${progress.total} done`}</Txt>
            {progress.done < progress.total && next && <Txt v="small" color={colors.muted} numberOfLines={2}>Up next: {next.title}</Txt>}
          </View>
        </Card>
      )}

      {topics.length > 0 && (
        <Section title="Topics">
          <Card style={{ paddingVertical: 4, paddingHorizontal: 0 }}>
            {topics.map((t, i) => {
              const group = groupProgress(topics, i);
              const done = group ? group.done === group.total : t.tracked && t.completed;
              return (
                <Pressable key={t.identifier} accessibilityRole="button" accessibilityLabel={`${t.title}${done ? ', done' : ''}`} onPress={() => (open ? read(t) : navigation.navigate('Plans'))}
                  style={({ pressed }) => [s.row, st.topic, { paddingLeft: space.lg + Math.min(t.level, 3) * 20 }, i > 0 && st.divider, pressed && { backgroundColor: colors.bg }]}>
                  <View style={[st.number, done && { backgroundColor: colors.success }]}>
                    {done ? <Check size={15} color={colors.white} strokeWidth={3} /> : <Txt v="tiny" color={colors.primary} allowFontScaling={false}>{numbers.get(t.identifier)}</Txt>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: t.level ? font.regular : font.semibold }}>{t.title}</Txt>
                    {group && <Txt v="small" color={colors.muted}>{group.done} of {group.total} done</Txt>}
                  </View>
                  {open ? <ChevronRight size={18} color={colors.faint} /> : <Lock size={16} color={colors.faint} />}
                </Pressable>
              );
            })}
          </Card>
        </Section>
      )}

      {open && item.pdf && topics.length > 0 && <Row title="Open the PDF" onPress={openPdf} />}
      {pairs.map(p => <Row key={p.id} title={`${KINDS[pairKind!].one} for this paper`} text={p.title} onPress={() => navigation.push('Detail', { kind: pairKind!, id: p.id })} />)}
      {open && !topics.length && !item.pdf && <Empty icon={Hourglass} title="Being prepared" text="This content isn't ready yet. Please check back soon." />}
    </Screen>
  );
}
const Row = ({ title, text, onPress }: { title: string; text?: string; onPress: () => void }) => (
  <Card onPress={onPress} style={[s.row, { gap: space.md, marginTop: space.md }]} label={title}>
    <FileText size={22} color={colors.primary} />
    <View style={{ flex: 1 }}><Txt v="label">{title}</Txt>{!!text && <Txt v="small" color={colors.muted} numberOfLines={1}>{text}</Txt>}</View>
    <ChevronRight size={20} color={colors.faint} />
  </Card>
);
const st = StyleSheet.create({
  topic: { gap: 12, paddingRight: space.lg, paddingVertical: space.md, minHeight: 56 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  number: { minWidth: 30, height: 30, paddingHorizontal: 6, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
