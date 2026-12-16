import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Bell, BookOpen, ChevronRight, ClipboardList, FileClock, Flame, LucideIcon, Megaphone, NotebookPen, Sparkles, Trophy } from 'lucide-react-native';
import { Cover } from '../components/Cover';
import { Bar, Bone, Card, Empty, Failed, IconBtn, Pill, Ring, Screen, Section, Segments, Txt, s } from '../components/ui';
import { WEB_URL, fileUrl } from '../config';
import { apiGet } from '../lib/api';
import { classLabel, formatDate, titleCase } from '../lib/format';
import { Kind } from '../lib/resources';
import { useLoad, useOnReturn } from '../lib/useLoad';
import { useNav } from '../navigation/types';
import { useNotifications } from '../store/notifications';
import { useSession } from '../store/session';
import { colors, font, radius, space, subjectColor } from '../theme';

type Period = 'THIS_WEEK' | 'THIS_MONTH';
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export function HomeScreen() {
  const nav = useNav();
  const { user, username } = useSession();
  const unread = useNotifications(x => x.items.filter(n => !n.read).length);
  const [period, setPeriod] = useState<Period>('THIS_WEEK');
  const { data: d, error, loading, refreshing, refresh, retry, reload } = useLoad<any>(
    () => apiGet(`/api/studentDashboard/overview?userId=${encodeURIComponent(username || '')}&filterType=${period}`), period);
  // back from a test or a chapter: show the new numbers
  useOnReturn(reload);

  const name = titleCase(user?.firstName) || 'there';
  const photo = fileUrl(user?.profilePhoto);

  return (
    <Screen tab refreshing={refreshing} onRefresh={refresh}>
      <View style={[s.row, { gap: 12, marginBottom: space.lg }]}>
        <Pressable onPress={() => nav.navigate('Tabs', { screen: 'Account' })} accessibilityRole="button" accessibilityLabel="Your account" style={st.avatar}>
          {photo ? <Image source={{ uri: photo }} style={{ width: 46, height: 46 }} /> : <Txt v="heading" color={colors.primary}>{name[0]}</Txt>}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt v="small" color={colors.muted}>{[hello(), classLabel(user?.standard)].filter(Boolean).join(' · ')}</Txt>
          <Txt v="title" numberOfLines={1}>{name}</Txt>
        </View>
        <IconBtn icon={Bell} label={unread ? `Notifications, ${unread} unread` : 'Notifications'} badge={unread} bg={colors.white} onPress={() => nav.navigate('Notifications')} />
      </View>

      {loading && !d ? <Loading /> : !d ? <Failed message={error || ''} onRetry={retry} /> : (
        <>
          <StudyCard d={d} period={period} />
          <Continue d={d} />
          <View style={st.quick}>
            <Quick icon={NotebookPen} label="Notes" onPress={() => nav.navigate('Library', { group: 'notes' })} />
            <Quick icon={BookOpen} label="E-books" onPress={() => nav.navigate('Library', { group: 'ebooks' })} />
            <Quick icon={ClipboardList} label="Chapter tests" onPress={() => nav.navigate('Library', { group: 'chapter' })} />
            <Quick icon={FileClock} label="Past papers" onPress={() => nav.navigate('Library', { group: 'previous' })} />
          </View>

          <Section title="Your progress">
            <Segments value={period} onChange={setPeriod} options={[{ value: 'THIS_WEEK', label: 'This week' }, { value: 'THIS_MONTH', label: 'This month' }]} />
            <Card style={{ marginTop: space.md }}><StudyBars days={d.weekStudyDays || []} goal={d.dailyGoalMinutes || 60} /></Card>
            {!!d.overallProgress?.length && (
              <Card style={{ marginTop: space.md, gap: space.lg }}>
                {d.overallProgress.map((p: any, i: number) => (
                  <View key={i}>
                    <View style={[s.row, { justifyContent: 'space-between', marginBottom: 7 }]}>
                      <Txt v="label">{p.label || titleCase(p.type)}</Txt>
                      <Txt v="small" color={colors.muted}>{p.current} of {p.total}</Txt>
                    </View>
                    <Bar value={p.percent} />
                  </View>
                ))}
              </Card>
            )}
          </Section>

          {!!d.subjectPerformance?.length && (
            <Section title="Test scores by subject" action="All results" onAction={() => nav.navigate('Results')}>
              <Card style={{ gap: space.lg }}>
                {d.subjectPerformance.map((p: any, i: number) => (
                  <View key={i}>
                    <View style={[s.row, { justifyContent: 'space-between', marginBottom: 7 }]}>
                      <Txt v="label">{titleCase(p.subject)}</Txt>
                      <Txt v="label">{Math.round(p.percentage || 0)}%</Txt>
                    </View>
                    <Bar value={p.percentage} color={subjectColor(p.subject)} />
                  </View>
                ))}
              </Card>
            </Section>
          )}

          <Section title="Tests for you" action="See all" onAction={() => nav.navigate('Tabs', { screen: 'Tests' })}>
            {d.availableTests?.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.xl }} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}>
                {d.availableTests.slice(0, 8).map((t: any) => (
                  <Card key={t.identifier} style={st.test} onPress={() => nav.navigate('TakeTest', { id: t.identifier })}>
                    <Pill text={titleCase(t.subject)} color={colors.white} bg={subjectColor(t.subject)} />
                    <Txt v="label" numberOfLines={2} style={{ marginTop: 10, minHeight: 42 }}>{t.title || t.shortDescription}</Txt>
                    <Txt v="small" color={colors.muted} style={{ marginTop: 6 }}>{[t.duration && `${t.duration} min`, (t.qCount ?? t.qcount) && `${t.qCount ?? t.qcount} questions`].filter(Boolean).join(' · ')}</Txt>
                  </Card>
                ))}
              </ScrollView>
            ) : <Card><Txt color={colors.muted}>You're all caught up. New tests will show here.</Txt></Card>}
          </Section>

          {!!d.notices?.length && (
            <Section title="Notice board">
              <Card style={{ paddingVertical: 4 }}>
                {d.notices.slice(0, 4).map((n: any, i: number) => {
                  const link = n.link ? (/^https?:/i.test(n.link) ? n.link : WEB_URL + n.link) : null;
                  return (
                    <Pressable key={i} disabled={!link} onPress={() => Linking.openURL(link!).catch(() => {})} style={[s.row, st.line, i > 0 && st.divider]}>
                      <Megaphone size={19} color={n.unread ? colors.amber : colors.faint} />
                      <View style={{ flex: 1 }}>
                        <Txt v="label">{n.title}</Txt>
                        <Txt v="small" color={colors.muted}>{[titleCase(n.category?.toLowerCase()), formatDate(String(n.creationTime || '').slice(0, 10))].filter(Boolean).join(' · ')}</Txt>
                      </View>
                      {link && <ChevronRight size={18} color={colors.faint} />}
                    </Pressable>
                  );
                })}
              </Card>
            </Section>
          )}

          {!!d.latestNotes?.length && (
            <Section title="New notes" action="See all" onAction={() => nav.navigate('Library', { group: 'notes' })}>
              <Card style={{ paddingVertical: 4 }}>
                {d.latestNotes.slice(0, 4).map((n: any, i: number) => (
                  <Pressable key={i} disabled={!n.identifier} accessibilityRole="button" onPress={() => nav.navigate('Detail', { kind: 'notes', id: n.identifier })} style={[s.row, st.line, i > 0 && st.divider]}>
                    <Cover subject={n.subject || ''} standard={user?.standard} size={34} />
                    <View style={{ flex: 1 }}>
                      <Txt v="label" numberOfLines={1}>{n.title}</Txt>
                      <Txt v="small" color={colors.muted}>{titleCase(n.subject)}</Txt>
                    </View>
                    <ChevronRight size={18} color={colors.faint} />
                  </Pressable>
                ))}
              </Card>
            </Section>
          )}

          {!!d.recentAchievements?.length && (
            <Section title="Achievements">
              <Card style={{ paddingVertical: 4 }}>
                {d.recentAchievements.slice(0, 3).map((a: any, i: number) => (
                  <View key={i} style={[s.row, st.line, i > 0 && st.divider]}>
                    <View style={st.trophy}><Trophy size={19} color={colors.amber} /></View>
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
    </Screen>
  );
}

/** Study time against the goal, with the streak marked day by day. */
function StudyCard({ d, period }: { d: any; period: Period }) {
  const nav = useNav();
  const streak = d.currentStreak || 0;
  return (
    <View style={st.hero}>
      <View style={[s.row, { gap: space.lg }]}>
        <Ring value={d.percentAchieved} size={92} stroke={9} track="rgba(255,255,255,0.16)">
          <Txt v="title" color={colors.white} allowFontScaling={false}>{Math.round(d.percentAchieved || 0)}%</Txt>
        </Ring>
        <View style={{ flex: 1 }}>
          <Txt v="small" color={colors.sky}>Studied {period === 'THIS_WEEK' ? 'this week' : 'this month'}</Txt>
          <Txt v="display" color={colors.white} adjustsFontSizeToFit numberOfLines={1}>{d.totalStudyTimeFormatted || `${d.totalStudyTimeMinutes || 0} min`}</Txt>
          <Txt v="small" color={colors.sky}>Goal: {d.dailyGoalMinutes || 60} min a day</Txt>
        </View>
      </View>
      <View style={st.heroLine} />
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={[s.row, { gap: 6 }]}>
          <Flame size={20} color="#FFB347" fill={streak ? '#FFB347' : 'transparent'} />
          <Txt v="label" color={colors.white}>{streak ? `${streak}-day streak` : 'Start a streak today'}</Txt>
        </View>
        <Pressable onPress={() => nav.navigate('Plans', { tab: 'credits' })} hitSlop={10} accessibilityRole="button" style={[s.row, { gap: 5 }]}>
          <Sparkles size={16} color={colors.skyStrong} />
          <Txt v="label" color={colors.white} style={{ fontSize: 14 }}>{d.credits || 0} AI credits</Txt>
        </Pressable>
      </View>
      {!!d.weekDays?.length && (
        <View style={[s.row, { justifyContent: 'space-between', marginTop: space.md }]}>
          {d.weekDays.map((w: any, i: number) => (
            <View key={i} style={{ alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`${w.day}: ${w.active ? 'studied' : 'no study'}`}>
              <View style={[st.day, w.active && { backgroundColor: colors.amber, borderColor: colors.amber }]}>{w.active && <Flame size={14} color={colors.white} fill={colors.white} />}</View>
              <Txt v="tiny" color={colors.sky} allowFontScaling={false}>{String(w.day || '').slice(0, 3)}</Txt>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Continue({ d }: { d: any }) {
  const nav = useNav();
  const item = d.continueLearningNotes || d.continueLearningEbook;
  if (!item?.identifier) return null;
  const kind: Kind = d.continueLearningNotes ? 'notes' : 'ebooks';
  const progress = d.continueLearningProgress;
  return (
    <Card style={[s.row, { gap: space.lg, marginTop: space.md }]} onPress={() => nav.navigate('Detail', { kind, id: item.identifier })} label={`Continue ${item.title}`}>
      <Cover subject={item.subject} standard={item.standard} size={50} />
      <View style={{ flex: 1 }}>
        <Txt v="small" color={colors.amber} style={{ fontFamily: font.semibold }}>Pick up where you left off</Txt>
        <Txt v="label" numberOfLines={2}>{item.title}</Txt>
        {progress != null
          ? <View style={{ marginTop: 8 }}><Bar value={progress} color={colors.amber} h={6} /></View>
          : <Txt v="small" color={colors.muted}>{titleCase(item.subject)}</Txt>}
      </View>
      <ChevronRight size={20} color={colors.faint} />
    </Card>
  );
}

function StudyBars({ days, goal }: { days: { day: string; minutes: number }[]; goal: number }) {
  if (!days.length) return <Empty icon={BookOpen} title="No study time yet" text="Open a chapter and your minutes will appear here." />;
  const max = Math.max(goal, ...days.map(x => x.minutes || 0), 1);
  const H = 110;
  return (
    <View>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
        <Txt v="label">Minutes studied</Txt>
        <View style={[s.row, { gap: 6 }]}><View style={st.goalKey} /><Txt v="small" color={colors.muted}>{goal} min goal</Txt></View>
      </View>
      <View>
        <View style={[st.goal, { top: 18 + H - (goal / max) * H }]} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
          {days.map((x, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`${x.day}: ${x.minutes || 0} minutes`}>
              <View style={{ height: H + 18, justifyContent: 'flex-end', alignItems: 'center', width: '100%' }}>
                {x.minutes > 0 && <Txt v="tiny" allowFontScaling={false} style={{ marginBottom: 2 }}>{x.minutes}</Txt>}
                <View style={{ width: '100%', maxWidth: 26, height: Math.max(4, ((x.minutes || 0) / max) * H), borderRadius: 6, backgroundColor: x.minutes >= goal ? colors.primary : x.minutes > 0 ? '#8F97D0' : colors.track }} />
              </View>
              <Txt v="tiny" color={colors.muted} numberOfLines={1} allowFontScaling={false} style={{ marginTop: 6 }}>{days.length > 8 ? x.day : String(x.day).slice(0, 3)}</Txt>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const Quick = ({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ flex: 1, alignItems: 'center', opacity: pressed ? 0.6 : 1 }]}>
    <View style={st.quickIcon}><Icon size={23} color={colors.primary} /></View>
    <Txt v="tiny" style={{ marginTop: 7, textAlign: 'center' }}>{label}</Txt>
  </Pressable>
);
const Loading = () => <View style={{ gap: space.md }}><Bone h={216} r={24} /><Bone h={96} /><Bone h={80} /><Bone h={180} /></View>;

const st = StyleSheet.create({
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  hero: { backgroundColor: colors.primary, borderRadius: 24, padding: space.xl },
  heroLine: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginVertical: space.lg },
  day: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  quick: { flexDirection: 'row', marginTop: space.xl, gap: 6 },
  quickIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  test: { width: 212 },
  line: { gap: 12, paddingVertical: space.md, minHeight: 56 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  trophy: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.amberSoft, alignItems: 'center', justifyContent: 'center' },
  goal: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.amber },
  goalKey: { width: 14, borderTopWidth: 2, borderColor: colors.amber, borderRadius: radius.sm },
});
