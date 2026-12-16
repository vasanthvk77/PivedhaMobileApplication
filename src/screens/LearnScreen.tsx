import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BookOpen, ChevronRight, ClipboardList, FileClock, GraduationCap, LucideIcon, NotebookPen, ScrollText, Users } from 'lucide-react-native';
import { Card, Screen, Section, Txt, s } from '../components/ui';
import { classLabel } from '../lib/format';
import { useNav } from '../navigation/types';
import { useSession } from '../store/session';
import { colors, space } from '../theme';

type Item = { icon: LucideIcon; title: string; text: string; go: (nav: ReturnType<typeof useNav>) => void };
const STUDY: Item[] = [
  { icon: NotebookPen, title: 'Notes', text: 'Chapter by chapter, with progress', go: n => n.navigate('Library', { group: 'notes' }) },
  { icon: BookOpen, title: 'E-books', text: 'Full textbooks to read in the app', go: n => n.navigate('Library', { group: 'ebooks' }) },
  { icon: ScrollText, title: 'Syllabus', text: 'What your exams will cover', go: n => n.navigate('Library', { group: 'syllabus' }) },
];
const PRACTISE: Item[] = [
  { icon: ClipboardList, title: 'Chapter tests', text: "This year's papers and answer keys", go: n => n.navigate('Library', { group: 'chapter' }) },
  { icon: FileClock, title: 'Previous year papers', text: 'Past papers with answer keys', go: n => n.navigate('Library', { group: 'previous' }) },
];
const MORE: Item[] = [
  { icon: GraduationCap, title: 'Entrance exams', text: 'Dates, eligibility and links', go: n => n.navigate('Exams') },
  { icon: Users, title: 'My classes', text: 'Live tutoring and class links', go: n => n.navigate('Classes') },
];

export function LearnScreen() {
  const standard = useSession(x => x.user?.standard);
  return (
    <Screen tab>
      <Txt v="display" accessibilityRole="header" style={{ marginTop: space.sm }}>Learn</Txt>
      <Txt color={colors.muted}>{classLabel(standard) ? `Everything for ${classLabel(standard)}` : 'Everything for your class'}</Txt>
      <Group title="Study" items={STUDY} />
      <Group title="Practise" items={PRACTISE} />
      <Group title="More" items={MORE} />
    </Screen>
  );
}
function Group({ title, items }: { title: string; items: Item[] }) {
  const nav = useNav();
  return (
    <Section title={title}>
      <View style={{ gap: space.md }}>
        {items.map(({ icon: Icon, ...i }) => (
          <Card key={i.title} onPress={() => i.go(nav)} style={[s.row, { gap: space.lg }]} label={`${i.title}. ${i.text}`}>
            <View style={st.icon}><Icon size={24} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Txt v="heading">{i.title}</Txt>
              <Txt v="small" color={colors.muted}>{i.text}</Txt>
            </View>
            <ChevronRight size={20} color={colors.faint} />
          </Card>
        ))}
      </View>
    </Section>
  );
}
const st = StyleSheet.create({ icon: { width: 50, height: 50, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' } });
