import React, { useState } from 'react';
import { Animated, Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Bell, Book, BookOpen, CalendarDays, ChevronRight, ClipboardList, FileClock, FileText, Flame, LucideIcon, Megaphone, NotebookPen, Sparkles, SquareCheck, Trophy } from 'lucide-react-native';
import { Cover } from '../components/Cover';
import { DateRangeSheet, Range, isoDay, rangeText } from '../components/DateRange';
import { Bar, Bone, Btn, Card, Empty, Failed, IconBtn, Pill, Ring, Screen, Section, Segments, Tile, Txt, s } from '../components/ui';
import { WEB_URL, fileUrl } from '../config';
import { apiGet } from '../lib/api';
import { MONTHS, classLabel, formatDate, titleCase } from '../lib/format';
import { Kind } from '../lib/resources';
import { useDance } from '../lib/useDance';
import { useLoad, useOnReturn } from '../lib/useLoad';
import { useNav } from '../navigation/types';
import { useNotifications } from '../store/notifications';
import { useSession } from '../store/session';
import { colors, font, radius, shadow, size, space, subjectColor, tones, Tone } from '../theme';

type Period = 'THIS_WEEK' | 'THIS_MONTH' | 'CUSTOM';
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export function HomeScreen() {
  const nav = useNav();
  const { user, username } = useSession();
  const unread = useNotifications(x => x.items.filter(n => !n.read).length);
  const [period, setPeriod] = useState<Period>('THIS_WEEK');
  const [range, setRange] = useState<Range | null>(null);
  const move = useDance();
  const [picking, setPicking] = useState(false);
  const filter = period === 'CUSTOM' && range ? `CUSTOM&startDate=${isoDay(range.from)}&endDate=${isoDay(range.to)}` : period;
  const showing = period === 'CUSTOM' && range ? rangeText(range) : period === 'THIS_MONTH' ? 'This month' : 'This week';
  const { data: d, error, loading, refreshing, refresh, retry, reload } = useLoad<any>(
    () => apiGet(`/api/studentDashboard/overview?userId=${encodeURIComponent(username || '')}&filterType=${filter}`), filter);
  // back from a test or a chapter: show the new numbers
  useOnReturn(reload);

  const name = titleCase(user?.firstName) || 'there';
  const photo = fileUrl(user?.profilePhoto);

  // something unread moves the notice board up
  const notices = !!d?.notices?.length && (
    <Section title="Notice board">
      <Card style={{ paddingVertical: space.xs }}>
        {d.notices.slice(0, 4).map((n: any, i: number) => {
          const link = n.link ? (/^https?:/i.test(n.link) ? n.link : WEB_URL + n.link) : null;
          return (
            <Pressable key={i} disabled={!link} onPress={() => Linking.openURL(link!).catch(() => {})} style={[s.row, st.line, i > 0 && st.divider]}>
              <Megaphone size={size.iconMd} color={n.unread ? tones.rose.fg : colors.faint} />
              <View style={{ flex: 1 }}>
                <Txt v="label">{n.title}</Txt>
                <Txt v="small" color={colors.muted}>{[titleCase(n.category?.toLowerCase()), formatDate(String(n.creationTime || '').slice(0, 10))].filter(Boolean).join(' · ')}</Txt>
              </View>
              {link && <ChevronRight size={size.iconMd} color={colors.faint} />}
            </Pressable>
          );
        })}
      </Card>
    </Section>
  );

  return (
    <Screen tab refreshing={refreshing} onRefresh={refresh}>
      <View style={[s.row, { gap: space.md, marginBottom: space.lg }]}>
        <Pressable onPress={() => nav.navigate('Tabs', { screen: 'Account' })} accessibilityRole="button" accessibilityLabel="Your account" style={st.avatar}>
          {photo ? <Image source={{ uri: photo }} style={{ width: size.avatar, height: size.avatar }} /> : <Txt v="heading" color={colors.primary}>{name[0]}</Txt>}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt v="small" color={colors.muted}>{[hello(), classLabel(user?.standard)].filter(Boolean).join(' · ')}</Txt>
          <Txt v="title" numberOfLines={1}>{name}</Txt>
        </View>
        <IconBtn icon={Bell} label={unread ? `Notifications, ${unread} unread` : 'Notifications'} badge={unread} bg={colors.white} onPress={() => nav.navigate('Notifications')} />
      </View>

      {loading && !d ? <Loading /> : !d ? <Failed message={error || ''} onRetry={retry} /> : (
        <>
          <Streak d={d} />
          <Continue d={d} />
          <View style={st.quick}>
            <Quick icon={NotebookPen} tone="teal" move={move()} label="Notes" onPress={() => nav.navigate('Library', { group: 'notes' })} />
            <Quick icon={BookOpen} tone="indigo" move={move(true)} label="E-books" onPress={() => nav.navigate('Library', { group: 'ebooks' })} />
            <Quick icon={ClipboardList} tone="amber" move={move()} label="Chapter tests" onPress={() => nav.navigate('Library', { group: 'chapter' })} />
            <Quick icon={FileClock} tone="rose" move={move(true)} label="Previous year Q/A" onPress={() => nav.navigate('Library', { group: 'previous' })} />
          </View>
          {d.notices?.some((n: any) => n.unread) && notices}

          <Section title="Tests for you" action="See all" onAction={() => nav.navigate('Tabs', { screen: 'Tests' })}>
            {d.availableTests?.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
                {d.availableTests.slice(0, 8).map((t: any) => (
                  <Card key={t.identifier} style={st.test} onPress={() => nav.navigate('TakeTest', { id: t.identifier })}>
                    <Pill text={titleCase(t.subject)} color={colors.white} bg={subjectColor(t.subject)} />
                    <Txt v="label" numberOfLines={2} style={{ marginTop: space.md, minHeight: 40 }}>{t.title || t.shortDescription}</Txt>
                    <Txt v="small" color={colors.muted} style={{ marginTop: space.sm }}>{[t.duration && `${t.duration} min`, (t.qCount ?? t.qcount) && `${t.qCount ?? t.qcount} questions`].filter(Boolean).join(' · ')}</Txt>
                  </Card>
                ))}
              </ScrollView>
            ) : <Card><Txt v="note" color={colors.muted}>You're all caught up. New tests will show here.</Txt></Card>}
          </Section>

          {!!d.latestNotes?.length && (
            <Section title="New notes" action="See all" onAction={() => nav.navigate('Library', { group: 'notes' })}>
              <Card style={{ paddingVertical: space.xs }}>
                {d.latestNotes.slice(0, 4).map((n: any, i: number) => (
                  <Pressable key={i} disabled={!n.identifier} accessibilityRole="button" onPress={() => nav.navigate('Detail', { kind: 'notes', id: n.identifier })} style={[s.row, st.line, i > 0 && st.divider]}>
                    <Cover subject={n.subject || ''} standard={user?.standard} size={32} />
                    <View style={{ flex: 1 }}>
                      <Txt v="label" numberOfLines={1}>{n.title}</Txt>
                      <Txt v="small" color={colors.muted}>{titleCase(n.subject)}</Txt>
                    </View>
                    <ChevronRight size={size.iconMd} color={colors.faint} />
                  </Pressable>
                ))}
              </Card>
            </Section>
          )}

          {!d.notices?.some((n: any) => n.unread) && notices}

          <Section title="Your progress">
            <Segments value={period} onChange={p => (p === 'CUSTOM' ? setPicking(true) : setPeriod(p))} options={[{ value: 'THIS_WEEK', label: 'This week' }, { value: 'THIS_MONTH', label: 'This month' }, { value: 'CUSTOM', label: 'Custom' }]} />
            {period === 'CUSTOM' && (
              <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={`Change dates, showing ${showing}`} hitSlop={8} style={[s.row, st.range]}>
                <CalendarDays size={size.iconSm} color={tones.indigo.fg} /><Txt v="small" color={colors.muted}>Showing {showing}</Txt>
              </Pressable>
            )}
            {!!error && <Txt v="small" color={colors.danger} style={{ marginTop: space.sm }}>{error}</Txt>}
            <View style={[{ marginTop: space.md }, loading && st.stale]}><StudyCard d={d} showing={showing} /></View>
            <Card style={{ marginTop: space.md }}><StudyBars days={d.weekStudyDays || []} goal={d.dailyGoalMinutes || 60} /></Card>
            {!!d.overallProgress?.length && (
              <Card style={{ marginTop: space.md, gap: space.lg }}>
                {d.overallProgress.map((p: any, i: number) => {
                  const look = progressLook(`${p.type || ''} ${p.label || ''}`);
                  return (
                    <View key={i} style={[s.row, { gap: space.md }]}>
                      <Tile small solid icon={look.icon} tone={look.tone} />
                      <View style={{ flex: 1, gap: space.xs }}>
                        <View style={[s.row, { justifyContent: 'space-between' }]}>
                          <Txt v="label">{p.label || titleCase(p.type)}</Txt>
                          <Txt v="label" color={tones[look.tone].fg}>{Math.round(p.percent || 0)}%</Txt>
                        </View>
                        <Bar value={p.percent} color={tones[look.tone].solid} h={6} />
                        <Txt v="small" color={colors.muted}>{p.current} of {p.total}</Txt>
                      </View>
                    </View>
                  );
                })}
              </Card>
            )}
          </Section>

          {!!d.subjectPerformance?.length && (
            <Section title="Test scores by subject" action="All results" onAction={() => nav.navigate('Results')}>
              <Card style={{ gap: space.lg }}>
                {d.subjectPerformance.map((p: any, i: number) => (
                  <View key={i}>
                    <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.sm }]}>
                      <Txt v="label">{titleCase(p.subject)}</Txt>
                      <Txt v="label">{Math.round(p.percentage || 0)}%</Txt>
                    </View>
                    <Bar value={p.percentage} color={subjectColor(p.subject)} />
                  </View>
                ))}
              </Card>
            </Section>
          )}

          {!!d.recentAchievements?.length && (
            <Section title="Achievements">
              <Card style={{ paddingVertical: space.xs }}>
                {d.recentAchievements.slice(0, 3).map((a: any, i: number) => (
                  <View key={i} style={[s.row, st.line, i > 0 && st.divider]}>
                    <Tile small icon={Trophy} tone="amber" />
                    <View style={{ flex: 1 }}>
                      <Txt v="label">{a.title}</Txt>
                      <Txt v="small" color={colors.muted}>{[a.description, formatDate(a.earnedDate)].filter(Boolean).join(' · ')}</Txt>
                    </View>
                  </View>
                ))}
              </Card>
            </Section>
          )}
        </>
      )}
      <DateRangeSheet open={picking} value={range} onClose={() => setPicking(false)} onApply={r => { setRange(r); setPeriod('CUSTOM'); setPicking(false); }} />
    </Screen>
  );
}

function Streak({ d }: { d: any }) {
  const nav = useNav();
  const streak = d.currentStreak || 0;
  return (
    <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
      <View style={[s.row, { gap: space.sm }]}>
        <Flame size={size.iconMd} color={colors.flame} fill={streak ? colors.flame : 'transparent'} />
        <Txt v="label">{streak ? `${streak}-day streak` : 'Start a streak today'}</Txt>
      </View>
      <Pressable onPress={() => nav.navigate('Plans', { tab: 'credits' })} hitSlop={10} accessibilityRole="button" style={[s.row, { gap: space.xs }]}>
        <Sparkles size={size.iconSm} color={tones.purple.fg} />
        <Txt v="label">{d.credits || 0} AI credits</Txt>
      </Pressable>
    </View>
  );
}

/** Study time against the goal for the chosen dates, with this week's streak marked day by day. */
function StudyCard({ d, showing }: { d: any; showing: string }) {
  return (
    <View style={st.hero}>
      <View style={[s.row, { gap: space.lg }]}>
        <Ring value={d.percentAchieved} size={96} stroke={8} color={tones.teal.solid}>
          <Txt v="title" allowFontScaling={false}>{Math.round(d.percentAchieved || 0)}%</Txt>
        </Ring>
        <View style={{ flex: 1 }}>
          <Txt v="small" color={colors.muted}>Studied · {showing}</Txt>
          <Txt v="display" adjustsFontSizeToFit numberOfLines={1}>{d.totalStudyTimeFormatted || `${d.totalStudyTimeMinutes || 0} min`}</Txt>
          <Txt v="small" color={colors.muted}>Goal: {d.dailyGoalMinutes || 60} min a day</Txt>
        </View>
      </View>
      {!!d.weekDays?.length && (
        <>
          <View style={st.heroLine} />
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            {d.weekDays.map((w: any, i: number) => (
              <View key={i} style={{ alignItems: 'center', gap: space.xs }} accessible accessibilityLabel={`${w.day}: ${w.active ? 'studied' : 'no study'}`}>
                <View style={[st.day, w.active && { backgroundColor: colors.flame, borderColor: colors.flame }]}>{w.active && <Flame size={size.iconSm} color={colors.white} fill={colors.white} />}</View>
                <Txt v="tiny" color={colors.muted} allowFontScaling={false}>{String(w.day || '').slice(0, 3)}</Txt>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/** The one thing to do next: carry on, or start the first chapter. */
function Continue({ d }: { d: any }) {
  const nav = useNav();
  const item = d.continueLearningNotes || d.continueLearningEbook;
  if (!item?.identifier) {
    return (
      <Card style={{ gap: space.md }}>
        <View style={[s.row, { gap: space.md }]}>
          <Tile icon={NotebookPen} tone="purple" />
          <View style={{ flex: 1 }}>
            <Txt v="heading">Start your first chapter</Txt>
            <Txt v="note" color={colors.muted}>Pick a topic from your class notes. We'll keep your place.</Txt>
          </View>
        </View>
        <Btn title="Open notes" onPress={() => nav.navigate('Library', { group: 'notes' })} />
      </Card>
    );
  }
  const kind: Kind = d.continueLearningNotes ? 'notes' : 'ebooks';
  const progress = d.continueLearningProgress;
  return (
    <Card style={{ gap: space.lg }}>
      <View style={[s.row, { gap: space.lg }]}>
        <Cover subject={item.subject} standard={item.standard} image={item.image} size={80} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt v="small" color={tones.purple.fg} style={{ fontFamily: font.semibold }}>Continue learning</Txt>
          <Txt v="heading" numberOfLines={2}>{item.title}</Txt>
          <Txt v="small" color={colors.muted}>{[titleCase(item.subject), classLabel(item.standard)].filter(Boolean).join(' · ')}</Txt>
          {progress != null && (
            <View style={[s.row, { gap: space.sm, marginTop: space.xs }]}>
              <View style={{ flex: 1 }}><Bar value={progress} color={tones.purple.solid} h={6} /></View>
              <Txt v="tiny" color={tones.purple.fg}>{Math.round(progress)}%</Txt>
            </View>
          )}
        </View>
      </View>
      <Btn title="Resume" onPress={() => nav.navigate('Detail', { kind, id: item.identifier })} />
    </Card>
  );
}

/** A month or custom dates come as weeks, "Dec 1 - Dec 7". Gives the two label lines and how many days the bar covers. */
function weekOf(label: string) {
  const m = /^([A-Z][a-z]{2}) (\d+) - ([A-Z][a-z]{2}) (\d+)$/.exec(label);
  if (!m) return null;
  const a = new Date(2000, MONTHS.indexOf(m[1]), Number(m[2]));
  const b = new Date(MONTHS.indexOf(m[3]) < MONTHS.indexOf(m[1]) ? 2001 : 2000, MONTHS.indexOf(m[3]), Number(m[4]));
  return { days: Math.round((b.getTime() - a.getTime()) / 864e5) + 1, top: m[2] === m[4] && m[1] === m[3] ? m[2] : `${m[2]}–${m[4]}`, under: m[1] === m[3] ? m[1] : `${m[1]}–${m[3]}` };
}

function StudyBars({ days, goal }: { days: { day: string; minutes: number }[]; goal: number }) {
  if (!days.length) return <Empty icon={BookOpen} title="No study time yet" text="Open a chapter and your minutes will appear here." />;
  const weeks = days.map(x => weekOf(String(x.day)));
  const weekly = weeks.some(Boolean);
  const line = weekly ? goal * Math.max(...weeks.map(w => w?.days || 1)) : goal;
  const max = Math.max(line, ...days.map(x => x.minutes || 0), 1);
  const H = 110;
  const wide = days.length > 7;
  const bars = (
    <View style={wide ? { width: days.length * 52 } : undefined}>
      <View style={[st.goal, { top: 18 + H - (line / max) * H }]} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
        {days.map((x, i) => {
          const w = weeks[i];
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`${x.day}: ${x.minutes || 0} minutes`}>
              <View style={{ height: H + 18, justifyContent: 'flex-end', alignItems: 'center', width: '100%' }}>
                {x.minutes > 0 && <Txt v="tiny" allowFontScaling={false} style={{ marginBottom: 2 }}>{x.minutes}</Txt>}
                <View style={{ width: '100%', maxWidth: 24, height: Math.max(4, ((x.minutes || 0) / max) * H), borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, overflow: 'hidden', backgroundColor: colors.track }}>
                  {x.minutes > 0 && <Fade tone={x.minutes >= goal * (w?.days || 1) ? 'amber' : 'purple'} />}
                </View>
              </View>
              <Txt v="tiny" color={colors.muted} numberOfLines={1} allowFontScaling={false} style={{ marginTop: space.sm }}>{w ? w.top : String(x.day).slice(0, 3)}</Txt>
              {w && <Txt v="tiny" color={colors.faint} numberOfLines={1} allowFontScaling={false}>{w.under}</Txt>}
            </View>
          );
        })}
      </View>
    </View>
  );
  return (
    <View>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
        <Txt v="label">Minutes studied</Txt>
        <View style={[s.row, { gap: space.sm }]}><View style={st.goalKey} /><Txt v="small" color={colors.muted}>{weekly ? `${line} min a week goal` : `${line} min goal`}</Txt></View>
      </View>
      {wide ? <ScrollView horizontal showsHorizontalScrollIndicator={false}>{bars}</ScrollView> : bars}
    </View>
  );
}

/** Books, notes and tests keep the same icon and colour as on the website. */
const progressLook = (what: string): { icon: LucideIcon; tone: Tone } =>
  /note/i.test(what) ? { icon: FileText, tone: 'teal' } : /test/i.test(what) ? { icon: SquareCheck, tone: 'amber' } : /book/i.test(what) ? { icon: Book, tone: 'indigo' } : { icon: BookOpen, tone: 'rose' };

/** Fills a bar with a tone, light at the top. */
function Fade({ tone }: { tone: Tone }) {
  const id = `fade${React.useId().replace(/\W/g, '')}`;
  return (
    <Svg width="100%" height="100%">
      <Defs><LinearGradient id={id} x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor={tones[tone].solid} /><Stop offset="1" stopColor={tones[tone].light} /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

const Quick = ({ icon: Icon, tone, move, label, onPress }: { icon: LucideIcon; tone: Tone; move: ReturnType<ReturnType<typeof useDance>>; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ flex: 1, alignItems: 'center', opacity: pressed ? 0.6 : 1 }]}>
    <Animated.View style={[st.quickIcon, { backgroundColor: tones[tone].bg }, move]}><Icon size={size.iconLg} color={tones[tone].fg} /></Animated.View>
    <Txt v="tiny" style={{ marginTop: space.sm, textAlign: 'center' }}>{label}</Txt>
  </Pressable>
);
const Loading = () => <View style={{ gap: space.md }}><Bone h={216} r={radius.xl} /><Bone h={96} /><Bone h={80} /><Bone h={180} /></View>;

const st = StyleSheet.create({
  avatar: { width: size.avatar, height: size.avatar, borderRadius: radius.pill, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  hero: { backgroundColor: colors.card, borderRadius: radius.xl, padding: space.lg, borderWidth: 1, borderColor: colors.border, ...shadow },
  heroLine: { height: 1, backgroundColor: colors.border, marginVertical: space.lg },
  day: { width: size.marker, height: size.marker, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  quick: { flexDirection: 'row', marginTop: space.lg, gap: space.sm },
  quickIcon: { width: size.tile, height: size.tile, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  range: { gap: space.sm, marginTop: space.md, alignSelf: 'flex-start' },
  stale: { opacity: 0.6 },
  test: { width: 208 },
  line: { gap: space.md, paddingVertical: space.md, minHeight: size.row },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  goal: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.amber },
  goalKey: { width: 16, borderTopWidth: 2, borderColor: colors.amber, borderRadius: radius.sm },
});
