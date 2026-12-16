import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { ClipboardList, Clock3, FileCheck2, FileQuestion, History, Lock, RotateCcw, SearchX } from 'lucide-react-native';
import { Bones, Btn, Card, Chips, Empty, Failed, Pill, Screen, Segments, Txt, s } from '../components/ui';
import { apiGet } from '../lib/api';
import { track } from '../lib/analytics';
import { classLabel, titleCase, uniq } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { useNav } from '../navigation/types';
import { colors, space, subjectColor } from '../theme';

const isMcqOnly = (t: any) => {
  const types = [t.qTypes].flat().filter(Boolean) as string[];
  return types.length > 0 && types.every(q => q.toLowerCase() === 'mcq');
};

export function TestsScreen() {
  const nav = useNav();
  const [category, setCategory] = useState('');
  const [kind, setKind] = useState<'objective' | 'written'>('objective');
  const [subject, setSubject] = useState('');
  const { data, error, loading, refreshing, refresh, retry } = useLoad(async () => {
    const c = await apiGet('/api/testCategoryApi/get');
    const categories: { identifier: string; shortDescription?: string }[] = c?.testCategoryDtos || c?.data?.testCategoryDtos || [];
    // the API lists tests one category at a time
    const lists = await Promise.all(categories.map(x => apiGet(`/api/question/get?categoryId=${encodeURIComponent(x.identifier)}`)));
    return { categories, tests: lists.flatMap((l, i) => (l?.questionDtos || []).map((t: any) => ({ ...t, categoryId: t.categoryId || categories[i].identifier }))) };
  });
  useEffect(() => { track('pageView', '/Test'); }, []);

  const inKind = useMemo(() => (data?.tests || []).filter(t => (!category || t.categoryId === category) && isMcqOnly(t) === (kind === 'objective')), [data, category, kind]);
  const subjects = useMemo(() => uniq(inKind.map(t => t.subject)).sort(), [inKind]);
  const shown = inKind.filter(t => !subject || t.subject === subject);
  const names = new Map((data?.categories || []).map(c => [c.identifier, c.shortDescription || titleCase(c.identifier)]));

  return (
    <Screen tab scroll={false}>
      <View style={[s.row, { paddingHorizontal: space.xl, paddingTop: space.lg, justifyContent: 'space-between' }]}>
        <Txt v="display" accessibilityRole="header">Tests</Txt>
        <Btn small kind="soft" icon={History} title="Results" onPress={() => nav.navigate('Results')} />
      </View>
      <View style={{ paddingHorizontal: space.xl, paddingVertical: space.md }}>
        <Segments value={kind} onChange={k => { setKind(k); setSubject(''); }} options={[{ value: 'objective', label: 'Multiple choice' }, { value: 'written', label: 'Written' }]} />
      </View>
      <Chips options={[...names.keys()]} value={category} onChange={c => { setCategory(c); setSubject(''); }} all="All tests" label={c => names.get(c) || c} />
      <Chips options={subjects} value={subject} onChange={setSubject} all="All subjects" label={titleCase} />
      {loading && !refreshing ? <View style={{ padding: space.xl }}><Bones n={4} h={150} /></View> : error && !data ? <Failed message={error} onRetry={retry} /> : (
        <FlatList showsVerticalScrollIndicator={false}
          data={shown} keyExtractor={t => t.identifier} contentContainerStyle={{ padding: space.xl, paddingTop: space.sm, gap: space.md }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
          ListEmptyComponent={subject || category
            ? <Empty icon={SearchX} title="No tests here" text="Try another subject or category." action="Show all" onAction={() => { setSubject(''); setCategory(''); }} />
            : <Empty icon={ClipboardList} title="No tests right now" text="Tests you haven't finished yet will show up here." />}
          renderItem={({ item: t }) => {
            const count = t.qCount ?? t.qcount;
            const open = t.isEnabled === true;
            return (
              <Card style={{ overflow: 'hidden', paddingLeft: space.xl }}>
                <View style={[st.spine, { backgroundColor: subjectColor(t.subject) }]} />
                <View style={[s.row, { justifyContent: 'space-between', gap: 8 }]}>
                  <Txt v="small" color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>{[titleCase(t.subject), classLabel(t.standard)].filter(Boolean).join(' · ')}</Txt>
                  {!!t.difficulty && <Pill text={titleCase(t.difficulty)} />}
                </View>
                <Txt v="heading" style={{ marginTop: 4 }}>{t.title || t.shortDescription || 'Test'}</Txt>
                <View style={[s.row, { flexWrap: 'wrap', columnGap: space.lg, rowGap: 6, marginTop: 10 }]}>
                  {!!t.duration && <Fact icon={Clock3} text={`${t.duration} min`} />}
                  {!!count && <Fact icon={kind === 'objective' ? FileQuestion : FileCheck2} text={`${count} questions`} />}
                  {t.canWriteRetest && Number(t.numberOfAttempts) > 0 && <Fact icon={RotateCcw} text={`${t.numberOfAttempts} ${Number(t.numberOfAttempts) === 1 ? 'try' : 'tries'} left`} />}
                </View>
                <Btn small kind={open ? 'primary' : 'soft'} icon={open ? undefined : Lock} title={open ? 'Start test' : 'Unlock with a plan'} style={{ marginTop: space.lg }}
                  onPress={() => (open ? nav.navigate('TakeTest', { id: t.identifier }) : nav.navigate('Plans'))} />
              </Card>
            );
          }}
        />
      )}
    </Screen>
  );
}
const Fact = ({ icon: Icon, text }: { icon: typeof Clock3; text: string }) => <View style={[s.row, { gap: 5 }]}><Icon size={15} color={colors.muted} /><Txt v="small" color={colors.muted}>{text}</Txt></View>;
const st = StyleSheet.create({ spine: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 } });
