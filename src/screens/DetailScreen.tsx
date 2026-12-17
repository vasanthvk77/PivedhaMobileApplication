import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronRight, FileText, Hourglass, Lock } from 'lucide-react-native';
import { Cover } from '../components/Cover';
import { Bone, Bones, Btn, Card, Empty, Failed, Header, Ring, Screen, Section, Txt, s } from '../components/ui';
import { track } from '../lib/analytics';
import { classLabel, titleCase } from '../lib/format';
import { KINDS, Topic, getResource, groupProgress, topicNumbers, trackedProgress } from '../lib/resources';
import { sectionOf, useProtect } from '../protect';
import { useLoad, useOnReturn } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { colors, font, radius, size, space, tones } from '../theme';

export function DetailScreen({ route, navigation }: ScreenProps<'Detail'>) {
  const { kind, id } = route.params;
  const k = KINDS[kind];
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoad(() => getResource(kind, id), kind + id);
  useEffect(() => { track('viewContent', `${k.webPath}/${id}`); }, [k, id]);
  useProtect(sectionOf(kind, data?.item.locked));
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
  const openPdf = () => navigation.navigate('Pdf', { title: item.title, url: item.pdf!, trackPath: `${k.pdfPath}/${id}`, section: sectionOf(kind, item.locked) });
  const read = (t: Topic) => navigation.navigate('Reader', { kind, id, topicId: t.identifier, section: sectionOf(kind, item.locked) });

  const footer = !open
    ? <Btn title="See plans" icon={Lock} kind="amber" onPress={() => navigation.navigate('Plans')} />
    : topics.length
      ? <Btn title={progress.done === 0 ? 'Start reading' : progress.done === progress.total ? 'Read again' : 'Continue reading'} onPress={() => read(next)} />
      : item.pdf ? <Btn title="Open PDF" icon={FileText} onPress={openPdf} /> : null;

  return (
    <Screen header={<Header title={k.one} />} footer={footer} refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'center' }}>
        <Cover subject={item.subject} standard={item.standard} image={item.image} locked={!open} size={96} />
        <View style={{ flex: 1 }}>
          <Txt v="title" accessibilityRole="header">{item.title}</Txt>
          <Txt v="note" color={colors.muted} style={{ marginTop: space.xs }}>{[titleCase(item.subject), classLabel(item.standard)].filter(Boolean).join(' · ')}</Txt>
          <Txt v="small" color={colors.muted} style={{ marginTop: space.xs }}>{[item.chapterName, item.year, item.pages && `${item.pages} pages`, item.author && `By ${item.author}`].filter(Boolean).join(' · ')}</Txt>
        </View>
      </View>
      {!!item.description && <Txt v="note" color={colors.muted} style={{ marginTop: space.lg }}>{item.description}</Txt>}

      {!open && (
        <Card style={[s.row, { gap: space.md, marginTop: space.lg, backgroundColor: colors.amberSoft, borderColor: colors.amberBorder }]}>
          <Lock size={size.iconMd} color={colors.amberText} />
          <Txt style={{ flex: 1 }}>{list?.message || `This is part of a paid plan. Subscribe to unlock ${k.label.toLowerCase()} for your class.`}</Txt>
        </Card>
      )}

      {open && topics.length > 0 && progress.total > 0 && (
        <Card style={[s.row, { gap: space.lg, marginTop: space.lg }]}>
          <Ring value={progress.percent} size={64} stroke={8}><Txt v="label" allowFontScaling={false}>{progress.percent}%</Txt></Ring>
          <View style={{ flex: 1 }}>
            <Txt v="label">{progress.done === progress.total ? 'All done. Well read!' : `${progress.done} of ${progress.total} done`}</Txt>
            {progress.done < progress.total && next && <Txt v="small" color={colors.muted} numberOfLines={2}>Up next: {next.title}</Txt>}
          </View>
        </Card>
      )}

      {topics.length > 0 && (
        <Section title="Topics">
          <Card style={{ paddingVertical: space.xs, paddingHorizontal: 0 }}>
            {topics.map((t, i) => {
              const group = groupProgress(topics, i);
              const done = group ? group.done === group.total : t.tracked && t.completed;
              return (
                <Pressable key={t.identifier} accessibilityRole="button" accessibilityLabel={`${t.title}${done ? ', done' : ''}`} onPress={() => (open ? read(t) : navigation.navigate('Plans'))}
                  style={({ pressed }) => [s.row, st.topic, { paddingLeft: space.lg + Math.min(t.level, 3) * space.lg }, i > 0 && st.divider, pressed && { backgroundColor: colors.fill }]}>
                  <View style={[st.number, done && { backgroundColor: colors.success }]}>
                    {done ? <Check size={size.iconSm} color={colors.white} strokeWidth={3} /> : <Txt v="tiny" color={colors.primary} allowFontScaling={false}>{numbers.get(t.identifier)}</Txt>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: t.level ? font.regular : font.semibold }}>{t.title}</Txt>
                    {group && <Txt v="small" color={colors.muted}>{group.done} of {group.total} done</Txt>}
                  </View>
                  {open ? <ChevronRight size={size.iconMd} color={colors.faint} /> : <Lock size={size.iconSm} color={colors.faint} />}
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
    <FileText size={size.iconMd} color={tones.teal.fg} />
    <View style={{ flex: 1 }}><Txt v="label">{title}</Txt>{!!text && <Txt v="small" color={colors.muted} numberOfLines={1}>{text}</Txt>}</View>
    <ChevronRight size={size.iconMd} color={colors.faint} />
  </Card>
);
const st = StyleSheet.create({
  topic: { gap: space.md, paddingRight: space.lg, paddingVertical: space.md, minHeight: size.row },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  number: { minWidth: size.marker, height: size.marker, paddingHorizontal: space.xs, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
