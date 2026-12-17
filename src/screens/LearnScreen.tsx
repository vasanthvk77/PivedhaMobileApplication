import React from 'react';
import { View } from 'react-native';
import { BookOpen, ChevronRight, ClipboardList, FileClock, GraduationCap, LucideIcon, NotebookPen, ScrollText, Users } from 'lucide-react-native';
import { Card, Screen, Section, Tile, Txt, s } from '../components/ui';
import { classLabel } from '../lib/format';
import { useNav } from '../navigation/types';
import { useSession } from '../store/session';
import { colors, size, space, Tone } from '../theme';

type Item = { icon: LucideIcon; title: string; tone: Tone; text: string; go: (nav: ReturnType<typeof useNav>) => void };
const STUDY: Item[] = [
  { icon: NotebookPen, title: 'Notes', tone: 'teal', text: 'Chapter by chapter, with progress', go: n => n.navigate('Library', { group: 'notes' }) },
  { icon: BookOpen, title: 'E-books', tone: 'indigo', text: 'Full textbooks to read in the app', go: n => n.navigate('Library', { group: 'ebooks' }) },
  { icon: ScrollText, title: 'Syllabus', tone: 'blue', text: 'What your exams will cover', go: n => n.navigate('Library', { group: 'syllabus' }) },
];
const PRACTISE: Item[] = [
  { icon: ClipboardList, title: 'Chapter tests', tone: 'amber', text: "This year's papers and answer keys", go: n => n.navigate('Library', { group: 'chapter' }) },
  { icon: FileClock, title: 'Previous year Q/A', tone: 'rose', text: 'Past papers with answer keys', go: n => n.navigate('Library', { group: 'previous' }) },
];
const MORE: Item[] = [
  { icon: GraduationCap, title: 'Entrance exams', tone: 'purple', text: 'Dates, eligibility and links', go: n => n.navigate('Exams') },
  { icon: Users, title: 'My classes', tone: 'emerald', text: 'Live tutoring and class links', go: n => n.navigate('Classes') },
];

export function LearnScreen() {
  const standard = useSession(x => x.user?.standard);
  return (
    <Screen tab>
      <Txt v="display" accessibilityRole="header" style={{ marginTop: space.sm }}>Learn</Txt>
      <Txt v="note" color={colors.muted}>{classLabel(standard) ? `Everything for ${classLabel(standard)}` : 'Everything for your class'}</Txt>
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
            <Tile icon={Icon} tone={i.tone} />
            <View style={{ flex: 1 }}>
              <Txt v="heading">{i.title}</Txt>
              <Txt v="small" color={colors.muted}>{i.text}</Txt>
            </View>
            <ChevronRight size={size.iconMd} color={colors.faint} />
          </Card>
        ))}
      </View>
    </Section>
  );
}
