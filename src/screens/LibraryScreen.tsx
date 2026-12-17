import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { ChevronRight, Library, Search, SearchX } from 'lucide-react-native';
import { Cover } from '../components/Cover';
import { Bones, Card, Chips, Empty, Failed, Header, Pill, Screen, Segments, Txt, s } from '../components/ui';
import { track } from '../lib/analytics';
import { classLabel, classNo, titleCase, uniq } from '../lib/format';
import { KINDS, Kind, listResources } from '../lib/resources';
import { useProtect } from '../protect';
import { useLoad } from '../lib/useLoad';
import { LibraryGroup, ScreenProps } from '../navigation/types';
import { colors, font, radius, size, space, text } from '../theme';

const TITLES: Record<LibraryGroup, string> = { notes: 'Notes', ebooks: 'E-books', syllabus: 'Syllabus', reference: 'Reference books', chapter: 'Chapter tests', previous: 'Previous year papers' };

export function LibraryScreen({ route, navigation }: ScreenProps<'Library'>) {
  const { group } = route.params;
  useProtect(group);
  const papers = group === 'chapter' || group === 'previous';
  const [side, setSide] = useState<'qp' | 'ak'>(route.params.kind || 'qp');
  const kind: Kind = papers ? side : (group as Kind);
  const { data, error, loading, refreshing, refresh, retry } = useLoad(() => listResources(kind), kind);
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [cls, setCls] = useState('');
  const [year, setYear] = useState('');

  useEffect(() => { track('pageView', (group === 'chapter' ? '/ChapterTest' : '') + KINDS[kind].webPath); }, [group, kind]);

  const all = useMemo(() => (data || []).filter(r => !papers || r.locked === (group === 'chapter')), [data, papers, group]);
  const subjects = useMemo(() => uniq(all.map(r => r.subject)).sort(), [all]);
  const classes = useMemo(() => uniq(all.map(r => classNo(r.standard))).sort((a, b) => Number(a) - Number(b)), [all]);
  const years = useMemo(() => uniq(all.map(r => r.year)).sort((a, b) => Number(b) - Number(a)), [all]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(r =>
      (!subject || r.subject === subject) && (!cls || classNo(r.standard) === cls) && (!year || r.year === year) &&
      (!q || `${r.title} ${r.subject} ${r.chapterName} ${r.author}`.toLowerCase().includes(q)));
  }, [all, query, subject, cls, year]);
  const filtered = !!(query || subject || cls || year);
  const clear = () => { setQuery(''); setSubject(''); setCls(''); setYear(''); };

  return (
    <Screen scroll={false} header={<Header title={TITLES[group]} />}>
      <View style={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.sm }}>
        {papers && <Segments value={side} onChange={v => { setSide(v); clear(); }} options={[{ value: 'qp', label: 'Question papers' }, { value: 'ak', label: 'Answer keys' }]} />}
        <View style={st.search}>
          <Search size={size.iconMd} color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search by title or chapter" placeholderTextColor={colors.faint} accessibilityLabel="Search" returnKeyType="search" clearButtonMode="while-editing" style={st.searchInput} />
        </View>
      </View>
      <Chips options={subjects} value={subject} onChange={setSubject} all="All subjects" label={titleCase} />
      <Chips options={classes} value={cls} onChange={setCls} all="All classes" label={c => `Class ${c}`} />
      <Chips options={years} value={year} onChange={setYear} all="All years" />
      {loading && !refreshing ? <View style={{ padding: space.lg }}><Bones n={6} h={104} /></View> : error && !data ? <Failed message={error} onRetry={retry} /> : (
        <FlatList showsVerticalScrollIndicator={false}
          data={shown} keyExtractor={r => r.id} initialNumToRender={10} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: space.lg, paddingTop: space.md, gap: space.md, paddingBottom: space.xxxl }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
          ListEmptyComponent={filtered
            ? <Empty icon={SearchX} title="Nothing matches" text="Try another word or clear the filters." action="Clear filters" onAction={clear} />
            : <Empty icon={Library} title={`No ${KINDS[kind].label.toLowerCase()} yet`} text="New material for your class will show up here." />}
          renderItem={({ item: r }) => (
            <Card onPress={() => navigation.navigate('Detail', { kind, id: r.id })} style={[s.row, { gap: space.lg, padding: space.md }]} label={`${r.title}, ${titleCase(r.subject)}${r.enabled ? '' : ', locked'}`}>
              <Cover subject={r.subject} standard={r.standard} image={r.image} locked={!r.enabled} />
              <View style={{ flex: 1, gap: space.xs }}>
                <Txt v="label" numberOfLines={2}>{r.title}</Txt>
                <Txt v="small" color={colors.muted} numberOfLines={1}>{[titleCase(r.subject), r.chapterName, r.year].filter(Boolean).join(' · ') || classLabel(r.standard)}</Txt>
                {!r.enabled ? <Pill text="In paid plans" color={colors.amberText} bg={colors.amberSoft} /> : r.pages > 0 && <Txt v="small" color={colors.muted}>{r.pages} pages</Txt>}
              </View>
              <ChevronRight size={size.iconMd} color={colors.faint} />
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.lg, minHeight: size.control },
  searchInput: { flex: 1, fontFamily: font.regular, fontSize: text.body, color: colors.ink, paddingVertical: space.sm },
});
