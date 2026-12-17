import React, { useState } from 'react';
import { View } from 'react-native';
import { Award, ChevronRight, FileUp, Flag, Lightbulb } from 'lucide-react-native';
import { ReportIssue } from '../components/ReportIssue';
import { Bones, Btn, Card, Empty, Failed, Header, Pill, Ring, Screen, Section, Txt, s } from '../components/ui';
import { apiPost } from '../lib/api';
import { formatDate, parseDate, titleCase } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { useProtect } from '../protect';
import { ScreenProps } from '../navigation/types';
import { useSession } from '../store/session';
import { colors, radius, size, space, tones } from '../theme';

/** Multiple-choice results count answers; written results count marks. */
export function scoreOf(r: any) {
  const evals: any[] = Array.isArray(r?.questionEvaluation) ? r.questionEvaluation : [];
  const written = !r?.responses?.length && (evals.length > 0 || (Number(r?.totalMarks) > 0 && r?.correctAnswers == null));
  if (written) {
    const got = Number(evals.reduce((n, q) => n + (Number(q?.marksAwarded) || 0), 0).toFixed(2));
    const of = Number(r.totalMarks) || evals.reduce((n, q) => n + (Number(q?.maxMarks) || 0), 0);
    return { written, got, of, percent: of ? Math.round((got / of) * 100) : 0 };
  }
  const got = r?.correctAnswers ?? 0;
  const of = r?.totalQuestions ?? r?.responses?.length ?? 0;
  return { written, got, of, percent: Math.round(r?.scorePercent ?? (of ? (got / of) * 100 : 0)) };
}
export const scoreColor = (p: number) => (p >= 75 ? colors.success : p >= 40 ? colors.amber : colors.danger);
const when = (r: any) => r.submittedAt || r.creationTime;

export function ResultsScreen({ navigation }: ScreenProps<'Results'>) {
  const username = useSession(x => x.username);
  const { data, error, loading, refreshing, refresh, retry } = useLoad<any[]>(async () => {
    const r = await apiPost('/api/testResultApi/getByUserId', { userId: username });
    if (!r?.success) throw new Error(r?.message || 'Your results did not load.');
    return [...(r.testResultDtos || [])].sort((a, b) => (parseDate(when(b))?.getTime() || 0) - (parseDate(when(a))?.getTime() || 0));
  });
  const average = data?.length ? Math.round(data.reduce((n, r) => n + scoreOf(r).percent, 0) / data.length) : 0;
  return (
    <Screen header={<Header title="Test results" />} refreshing={refreshing} onRefresh={refresh}>
      {loading ? <Bones n={5} h={88} /> : error && !data ? <Failed message={error} onRetry={retry} /> : (
        <>
          {!!data?.length && (
            <View style={[s.row, { gap: space.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.xl, padding: space.lg, marginBottom: space.md }]}>
              <Ring value={average} size={80} stroke={8} color={tones.teal.solid}><Txt v="heading" allowFontScaling={false}>{average}%</Txt></Ring>
              <View style={{ flex: 1 }}>
                <Txt v="title">Average score</Txt>
                <Txt v="note" color={colors.muted}>From {data.length} {data.length === 1 ? 'test' : 'tests'}</Txt>
              </View>
            </View>
          )}
          <Card onPress={() => navigation.navigate('Submissions')} style={[s.row, { gap: space.md }]}>
            <FileUp size={size.iconMd} color={tones.blue.fg} />
            <View style={{ flex: 1 }}><Txt v="label">Written submissions</Txt><Txt v="small" color={colors.muted}>See which answer PDFs have been marked</Txt></View>
            <ChevronRight size={size.iconMd} color={colors.faint} />
          </Card>
          {!data?.length ? <Empty icon={Award} title="No results yet" text="Finish a test to see your score and what to work on." action="Find a test" onAction={() => navigation.navigate('Tabs', { screen: 'Tests' })} /> : (
            <View style={{ gap: space.md, marginTop: space.md }}>
              {data.map((r, i) => {
                const x = scoreOf(r);
                return (
                  <Card key={r.identifier || i} onPress={() => navigation.navigate('ResultDetail', { result: r })} style={[s.row, { gap: space.lg }]} label={`${titleCase(r.testId)}, ${x.percent} percent`}>
                    <Ring value={x.percent} size={56} stroke={4} color={scoreColor(x.percent)}><Txt v="tiny" allowFontScaling={false}>{x.percent}%</Txt></Ring>
                    <View style={{ flex: 1 }}>
                      <Txt v="label" numberOfLines={2}>{titleCase(r.testId) || 'Test'}</Txt>
                      <Txt v="small" color={colors.muted}>{x.got} of {x.of} {x.written ? 'marks' : 'correct'} · {formatDate(when(r))}</Txt>
                    </View>
                    <ChevronRight size={size.iconMd} color={colors.faint} />
                  </Card>
                );
              })}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

export function ResultDetailScreen({ route }: ScreenProps<'ResultDetail'>) {
  useProtect('test');
  const r = route.params.result;
  const x = scoreOf(r);
  const [report, setReport] = useState(false);
  return (
    <Screen header={<Header title="Result" />}>
      <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
        <Ring value={x.percent} size={144} stroke={12} color={scoreColor(x.percent)}>
          <Txt v="display" allowFontScaling={false}>{x.percent}%</Txt>
          <Txt v="small" color={colors.muted} allowFontScaling={false}>{x.got} of {x.of}</Txt>
        </Ring>
        <Txt v="title" style={{ marginTop: space.lg, textAlign: 'center' }}>{titleCase(r.testId) || 'Test'}</Txt>
        <Txt v="note" color={colors.muted}>{formatDate(when(r), true)}</Txt>
      </View>
      {!!r.suggestions && <Suggestion text={r.suggestions} />}
      {!!r.responses?.length && (
        <Section title="Your answers">
          <Card style={{ paddingVertical: space.xs }}>
            {r.responses.map((a: any, i: number) => (
              <View key={i} style={[s.row, { gap: space.md, paddingVertical: space.md }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <Txt v="label" style={{ width: 40 }}>Q{i + 1}</Txt>
                <View style={{ flex: 1 }}>
                  <Txt>You chose {a.userAnswer || 'nothing'}</Txt>
                  {!a.isCorrect && !!a.correctAnswer && <Txt v="small" color={colors.success}>Correct answer: {a.correctAnswer}</Txt>}
                </View>
                <Mark ok={!!a.isCorrect} skipped={!a.userAnswer} />
              </View>
            ))}
          </Card>
        </Section>
      )}
      {!!r.questionEvaluation?.length && (
        <Section title="Marks by question">
          <View style={{ gap: space.md }}>
            {r.questionEvaluation.map((q: any, i: number) => (
              <Card key={i}>
                <View style={[s.row, { justifyContent: 'space-between' }]}>
                  <Txt v="label">Question {String(q.questionNumber || i + 1).replace('QUESTION-', '')}</Txt>
                  <Txt v="label" color={scoreColor(((q.marksAwarded || 0) / (q.maxMarks || 1)) * 100)}>{q.marksAwarded ?? 0} / {q.maxMarks ?? 0}</Txt>
                </View>
                {!!q.reasoning && <Txt v="note" color={colors.muted} style={{ marginTop: space.sm }}>{q.reasoning}</Txt>}
                {!!q.studentAnswerExtracted && <Txt v="small" style={{ marginTop: space.sm }}>We read: “{q.studentAnswerExtracted}”</Txt>}
              </Card>
            ))}
          </View>
        </Section>
      )}
      <Btn kind="ghost" icon={Flag} title="Report a problem" onPress={() => setReport(true)} style={{ marginTop: space.lg }} />
      <ReportIssue open={report} onClose={() => setReport(false)} examId={r.testId} />
    </Screen>
  );
}
export const Mark = ({ ok, skipped }: { ok: boolean; skipped?: boolean }) => (!ok && skipped) ? <Pill text="Not answered" color={colors.muted} bg={colors.track} /> : <Pill text={ok ? 'Correct' : 'Wrong'} color={ok ? colors.success : colors.danger} bg={ok ? colors.successSoft : colors.dangerSoft} />;
export const Suggestion = ({ text }: { text: string }) => (
  <Card style={{ flexDirection: 'row', gap: space.md, backgroundColor: colors.amberSoft, borderColor: colors.amberBorder }}>
    <Lightbulb size={size.iconMd} color={colors.amberText} />
    <View style={{ flex: 1 }}><Txt v="label">What to work on</Txt><Txt style={{ marginTop: space.xs }}>{text}</Txt></View>
  </Card>
);
