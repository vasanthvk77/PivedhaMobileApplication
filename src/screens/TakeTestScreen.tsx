import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { errorCodes, isErrorWithCode, keepLocalCopy, pick, types } from '@react-native-documents/picker';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { Bookmark, Check, ClipboardX, Clock3, FileText, Flag, LayoutGrid, Trash2, Upload } from 'lucide-react-native';
import { ReportIssue } from '../components/ReportIssue';
import { Bar, Bones, Btn, Card, Empty, Failed, Header, IconBtn, Pill, Ring, Screen, Section, Sheet, Txt, s } from '../components/ui';
import { apiPost, errorText } from '../lib/api';
import { track } from '../lib/analytics';
import { classLabel, clock, hms, mathText, titleCase } from '../lib/format';
import { Answer, AnswerFile, Question, TestSession, answerLetters, clearSession, hasAnswer, letter, loadSession, questionsOf, saveSession } from '../lib/testSession';
import { isProtected, useProtect } from '../protect';
import { useLoad } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { toast } from '../store/toast';
import { colors, radius, size, space, text } from '../theme';
import { Mark, Suggestion, scoreColor } from './ResultsScreen';

const MAX_FILE = 10 * 1024 * 1024;
/** The server's advice names questions by id; show the number the student saw. */
const nameQuestions = (text: string, ids: string[]) =>
  text.replace(/(?:question\s+)?([\w-]+)/gi, (all, word) => (ids.includes(word) ? `question ${ids.indexOf(word) + 1}` : all));

type Checked = { correct: number; total: number; suggestions: string; byId: Record<string, { ok: boolean; answer?: string }> };

export function TakeTestScreen({ route, navigation }: ScreenProps<'TakeTest'>) {
  const { id } = route.params;
  useProtect('test');
  const { data, error, loading, retry } = useLoad(async () => {
    const [test, saved] = await Promise.all([apiPost('/api/question/getByIdentifier', { identifier: id }), loadSession(id)]);
    if (!test || test.success === false) throw new Error(test?.message || 'This test is not available.');
    return { test, saved };
  });
  useEffect(() => { track('viewContent', `/Test/${id}`); }, [id]);
  const questions = useMemo(() => questionsOf(data?.test), [data]);

  if (!data) {
    return (
      <Screen header={<Header title="Test" />}>
        {loading ? <Bones n={4} h={110} /> : <Failed message={error || ''} onRetry={retry} />}
      </Screen>
    );
  }
  if (!questions.length) return <Screen header={<Header title="Test" />}><Empty icon={ClipboardX} title="No questions yet" text="This test is still being prepared." action="Go back" onAction={navigation.goBack} /></Screen>;
  return <Running id={id} test={data.test} questions={questions} saved={data.saved} leave={() => navigation.goBack()} />;
}

function Running({ id, test, questions, saved, leave }: { id: string; test: any; questions: Question[]; saved: TestSession | null; leave: () => void }) {
  const written = (test.qTypes || []).includes('Subjective'); // answered on paper, uploaded as one PDF (also when the test mixes in MCQs)
  const minutes = parseInt(test.duration, 10) || 0;
  const title = test.title || test.shortDescription || 'Test';

  const [run, setRun] = useState<TestSession | null>(saved);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [sent, setSent] = useState<{ queued: boolean; message: string; marks?: string } | null>(null);
  const [map, setMap] = useState(false);
  const [report, setReport] = useState(false);
  const [problem, setProblem] = useState('');
  const [left, setLeft] = useState(false);
  const autoTried = useRef(false);

  const finished = !!checked || !!sent;
  const expired = !!run?.endAt && now >= run.endAt;
  const q = questions[run?.index || 0];

  // ---- session
  const patch = useCallback((p: Partial<TestSession>) => setRun(r => r && { ...r, ...p }), []);
  useEffect(() => { if (run && !finished && !left) saveSession(id, run); }, [id, run, finished, left]);
  useEffect(() => {
    if (!run?.endAt || finished) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [run?.endAt, finished]);

  const start = () => {
    const t = Date.now();
    setNow(t);
    setRun({ answers: {}, marked: {}, visited: { [questions[0].id]: true }, index: 0, endAt: minutes ? t + minutes * 60000 : null, file: null });
  };
  const go = (index: number) => {
    if (index < 0 || index >= questions.length) return;
    setMap(false);
    setRun(r => r && { ...r, index, visited: { ...r.visited, [questions[index].id]: true } });
  };
  const answer = (value: Answer) => { if (!expired && !busy) patch({ answers: { ...run!.answers, [q.id]: value } }); };

  usePreventRemove(!!run && !finished && !left, () => {
    if (busy) return;
    Alert.alert('Leave this test?', 'Your answers will be deleted and you will have to start again.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => { setLeft(true); clearSession(id); } },
    ]);
  });
  useEffect(() => { if (left) leave(); }, [left, leave]);

  // ---- submit
  const submit = useCallback(async () => {
    if (!run || busy || finished) return;
    setBusy(true); setProblem(''); setMap(false);
    const lateBy = run.endAt ? Math.max(0, Math.floor((Date.now() - run.endAt) / 1000)) : 0;
    try {
      if (written) {
        const base64 = await ReactNativeBlobUtil.fs.readFile(decodeURIComponent(run.file!.uri.replace(/^file:\/\//, '')), 'base64');
        const r = await apiPost('/admin/ai/testEvaluate', {
          questionPaper: id, totalmarks: String(questions.reduce((n, x) => n + x.mark, 0)),
          studentSheet: `data:application/pdf;base64,${base64}`, fileName: run.file!.name,
          isLate: lateBy > 0, uploadTimeAfterTest: lateBy > 0 ? hms(lateBy) : '00:00:00',
        }, { timeout: 120000 });
        if (!r?.success) throw new Error(r?.message || 'Your answers were not accepted. Please try again.');
        const evals: any[] = r.testResultDtoList?.questionEvaluation || [];
        setSent({
          queued: !!r.queued || !evals.length, message: (r.queued && r.message) || r.testResultDtoList?.suggestions || '',
          marks: evals.length ? `${Number(evals.reduce((n, e) => n + (Number(e.marksAwarded) || 0), 0).toFixed(2))} of ${r.testResultDtoList.totalMarks ?? ''} marks` : undefined,
        });
      } else {
        const r = await apiPost('/api/question/verifyAnswers', {
          testId: id, responses: questions.map(x => ({ questionId: x.id, question: x.text, options: x.options, userAnswer: answerLetters(x, run.answers[x.id]) })),
        }, { timeout: 60000 });
        if (!r?.success) throw new Error(r?.message || 'Your test was not submitted. Please try again.');
        setChecked({
          correct: r.correctAnswers || 0, total: r.totalQuestions || questions.length, suggestions: nameQuestions(String(r.suggestions || ''), questions.map(x => x.id)),
          byId: Object.fromEntries((r.responses || []).map((x: any) => [x.questionId, { ok: !!x.isCorrect, answer: x.correctAnswer }])),
        });
      }
      clearSession(id);
    } catch (e) { setProblem(errorText(e)); } finally { setBusy(false); }
  }, [run, busy, finished, written, questions, id]);

  // time is up: multiple choice goes in by itself; a written test waits for its PDF
  useEffect(() => {
    if (!expired || finished || autoTried.current) return;
    if (written && !run?.file) return;
    autoTried.current = true;
    submit();
  }, [expired, finished, written, run?.file, submit]);

  const done = run ? questions.filter(x => (written ? !!run.file : hasAnswer(run.answers[x.id]))).length : 0;
  const askSubmit = () => {
    if (written && !run?.file) { toast.error('Upload the PDF of your answers first.'); return; }
    if (!written && !expired && done < questions.length) {
      const first = questions.findIndex(x => !hasAnswer(run!.answers[x.id]));
      Alert.alert('Some questions are unanswered', `Answer all ${questions.length} questions to submit. ${questions.length - done} left.`, [{ text: `Go to question ${first + 1}`, onPress: () => go(first) }]);
      return;
    }
    Alert.alert('Submit your test?', "You can't change your answers after this.", [{ text: 'Not yet', style: 'cancel' }, { text: 'Submit', onPress: submit }]);
  };

  // ---- before
  if (!run) {
    return (
      <Screen header={<Header title="Before you start" />} footer={<Btn title="Start test" onPress={start} />}>
        <Txt v="display">{title}</Txt>
        <Txt v="note" color={colors.muted} style={{ marginTop: space.xs }}>{[titleCase(test.subject), classLabel(test.standard)].filter(Boolean).join(' · ')}</Txt>
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.lg }}>
          <Stat value={String(questions.length)} label="questions" />
          <Stat value={minutes ? String(minutes) : 'None'} label={minutes ? (minutes === 1 ? 'minute' : 'minutes') : 'time limit'} />
          <Stat value={String(questions.reduce((n, x) => n + x.mark, 0))} label="marks" />
        </View>
        <Section title="Good to know">
          <Card style={{ gap: space.md }}>
            {[
              written ? 'Write your answers on paper, scan them into one PDF (up to 10 MB) and upload it here.' : 'Answer every question before you submit.',
              minutes > 0 && (written ? 'You can still upload after time runs out, but it will be marked as late.' : 'When time runs out, your answers are submitted automatically.'),
              minutes > 0 && 'The clock keeps running if you close the app.',
              !written && 'Mark a question for review to find it again quickly.',
              'Leaving the test deletes your answers.',
            ].filter(Boolean).map(t => <View key={t as string} style={{ flexDirection: 'row', gap: space.sm }}><Check size={size.iconMd} color={colors.success} /><Txt style={{ flex: 1 }}>{t}</Txt></View>)}
          </Card>
        </Section>
        {!!test.instructions && <Section title="Instructions"><Card><Txt>{test.instructions}</Txt></Card></Section>}
      </Screen>
    );
  }

  // ---- after
  if (sent) {
    return (
      <Screen header={<Header title={title} />} footer={<Btn title="Done" onPress={leave} />}>
        <Empty icon={sent.queued ? Clock3 : Check} title={sent.queued ? 'Your answers are in' : sent.marks || 'Your test is marked'} text={sent.message || "We'll let you know when it has been marked. Follow it under Written submissions."} />
      </Screen>
    );
  }
  if (checked) {
    const percent = checked.total ? Math.round((checked.correct / checked.total) * 100) : 0;
    return (
      <Screen header={<Header title={title} right={<IconBtn icon={Flag} label="Report a problem" onPress={() => setReport(true)} />} />} footer={<Btn title="Done" onPress={leave} />}>
        <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
          <Ring value={percent} size={144} stroke={12} color={scoreColor(percent)}>
            <Txt v="display" allowFontScaling={false}>{percent}%</Txt>
            <Txt v="small" color={colors.muted} allowFontScaling={false}>{checked.correct} of {checked.total}</Txt>
          </Ring>
          <Txt v="title" style={{ marginTop: space.lg }}>{percent >= 75 ? 'Great work!' : percent >= 40 ? 'Good effort' : 'Keep practising'}</Txt>
        </View>
        {!!checked.suggestions && <Suggestion text={checked.suggestions} />}
        <Section title="Review your answers">
          <View style={{ gap: space.md }}>
            {questions.map((x, i) => (
              <Card key={x.id}>
                <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.sm }]}><Txt v="label" color={colors.muted}>Question {i + 1}</Txt><Mark ok={!!checked.byId[x.id]?.ok} skipped={!hasAnswer(run.answers[x.id])} /></View>
                <QuestionText q={x} />
                <Options q={x} answer={run.answers[x.id]} result={checked.byId[x.id]} />
              </Card>
            ))}
          </View>
        </Section>
        <ReportIssue open={report} onClose={() => setReport(false)} examId={id} />
      </Screen>
    );
  }

  // ---- during
  const remaining = run.endAt ? Math.max(0, Math.ceil((run.endAt - now) / 1000)) : null;
  const low = remaining !== null && remaining <= 300;
  const last = run.index === questions.length - 1;
  const marked = !!run.marked[q.id];
  return (
    <Screen
      scroll={false}
      header={(
        <View style={{ backgroundColor: colors.white }}>
          <Header title={`Question ${run.index + 1} of ${questions.length}`} right={(
            <View style={s.row}>
              {remaining !== null && (
                <View style={[s.row, st.clock, low && { backgroundColor: colors.dangerSoft }]} accessible accessibilityLabel={`${Math.ceil(remaining / 60)} minutes left`}>
                  <Clock3 size={size.iconSm} color={low ? colors.danger : colors.primary} />
                  <Txt v="label" allowFontScaling={false} color={low ? colors.danger : colors.primary} style={{ fontVariant: ['tabular-nums'] }}>{clock(remaining)}</Txt>
                </View>
              )}
              <IconBtn icon={LayoutGrid} label="All questions" onPress={() => setMap(true)} />
            </View>
          )} />
          <Bar value={(done / questions.length) * 100} h={3} />
        </View>
      )}
      footer={(
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Btn kind="soft" title="Back" disabled={run.index === 0} onPress={() => go(run.index - 1)} style={{ flex: 1 }} />
          {last || expired ? <Btn kind="amber" title="Submit" loading={busy} onPress={askSubmit} style={{ flex: 2 }} /> : <Btn title="Next" disabled={busy} onPress={() => go(run.index + 1)} style={{ flex: 2 }} />}
        </View>
      )}>
      <ScrollView showsVerticalScrollIndicator={false} key={`question-${q.id}`} contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}>
        {(!!problem || expired) && (
          <Card style={{ backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder, marginBottom: space.lg }}>
            <Txt v="label" color={colors.danger}>{problem ? 'Not submitted yet' : "Time's up"}</Txt>
            <Txt style={{ marginTop: space.xs }}>{problem || (written && !run.file ? 'Upload the PDF of your answers to finish. It will be marked as late.' : 'Submitting your answers.')}</Txt>
            {!!problem && <Btn small kind="danger" title="Try again" loading={busy} onPress={submit} style={{ marginTop: space.md, backgroundColor: colors.white }} />}
          </Card>
        )}
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
          <Pill text={`${q.mark} ${q.mark === 1 ? 'mark' : 'marks'}`} />
          <View style={s.row}>
            <IconBtn icon={Flag} label="Report a problem with this question" color={colors.muted} onPress={() => setReport(true)} />
            <Pressable accessibilityRole="button" accessibilityState={{ selected: marked }} disabled={expired} onPress={() => patch({ marked: { ...run.marked, [q.id]: !marked } })} style={[s.row, st.review, marked && { backgroundColor: colors.amberSoft }]}>
              <Bookmark size={size.iconSm} color={marked ? colors.amberText : colors.muted} fill={marked ? colors.amber : 'transparent'} />
              <Txt v="label" color={marked ? colors.amberText : colors.muted}>{marked ? 'For review' : 'Review later'}</Txt>
            </Pressable>
          </View>
        </View>
        <QuestionText q={q} large />
        {written ? (
          <>
            {q.options.length > 0 && <Options q={q} />}
            <AnswerUpload file={run.file} disabled={busy} onChange={file => patch({ file })} />
          </>
        ) : (
          <>
            {q.type === 'multi' && <Txt v="small" color={colors.muted} style={{ marginTop: space.md }}>Choose all that apply.</Txt>}
            <Options q={q} answer={run.answers[q.id]} onAnswer={expired ? undefined : answer} />
            {hasAnswer(run.answers[q.id]) && !expired && <Btn small kind="ghost" title="Clear answer" onPress={() => answer(q.type === 'multi' ? [] : '')} style={{ alignSelf: 'flex-start', marginTop: space.sm }} />}
          </>
        )}
      </ScrollView>

      <Sheet open={map} onClose={() => setMap(false)} title="All questions">
        <Txt v="note" color={colors.muted} style={{ marginBottom: space.lg }}>{done} of {questions.length} answered</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {questions.map((x, i) => {
            const a = written ? !!run.file : hasAnswer(run.answers[x.id]);
            const m = run.marked[x.id];
            return (
              <Pressable key={x.id} onPress={() => go(i)} accessibilityRole="button" accessibilityLabel={`Question ${i + 1}, ${a ? 'answered' : 'not answered'}${m ? ', for review' : ''}`}
                style={[st.cell, run.visited[x.id] && { borderColor: colors.faint }, a && { backgroundColor: colors.primary, borderColor: colors.primary }, i === run.index && { borderColor: colors.amber, borderWidth: 2 }]}>
                <Txt v="label" color={a ? colors.white : colors.ink} allowFontScaling={false}>{i + 1}</Txt>
                {m && <View style={st.dot} />}
              </Pressable>
            );
          })}
        </View>
        <View style={[s.row, { gap: space.lg, marginVertical: space.lg }]}>
          <View style={[s.row, { gap: space.sm }]}><View style={[st.key, { backgroundColor: colors.primary }]} /><Txt v="small">Answered</Txt></View>
          <View style={[s.row, { gap: space.sm }]}><View style={[st.key, { borderWidth: 1.5, borderColor: colors.faint }]} /><Txt v="small">Not answered</Txt></View>
          <View style={[s.row, { gap: space.sm }]}><View style={[st.key, { backgroundColor: colors.amber }]} /><Txt v="small">For review</Txt></View>
        </View>
        <Btn kind="amber" title="Submit test" loading={busy} onPress={() => { setMap(false); setTimeout(askSubmit, 350); }} />
      </Sheet>
      <ReportIssue key={`report-${q.id}`} open={report} onClose={() => setReport(false)} examId={id} question={String(run.index + 1)} />
    </Screen>
  );
}

const QuestionText = ({ q, large }: { q: Question; large?: boolean }) => (
  <>
    {!!q.passage && <View style={st.passage}><Txt>{mathText(q.passage)}</Txt></View>}
    <Txt selectable={!isProtected('test')} style={large ? { fontSize: text.title, lineHeight: 28 } : undefined}>{mathText(q.text)}</Txt>
  </>
);

/** Read-only without `onAnswer`; with `result` it shows what was right. */
function Options({ q, answer, onAnswer, result }: { q: Question; answer?: Answer; onAnswer?: (a: Answer) => void; result?: { ok: boolean; answer?: string } }) {
  const multi = q.type === 'multi';
  const right: string[] = (result?.answer || '').toUpperCase().match(/\b[A-Z]\b/g) || [];
  return (
    <View style={{ gap: space.md, marginTop: space.lg }}>
      {q.options.map((o, i) => {
        const on = Array.isArray(answer) ? answer.includes(o) : answer === o;
        const good = result && ((result.ok && on) || right.includes(letter(i)));
        const bad = result && on && !good;
        const tone = good ? colors.success : bad ? colors.danger : on ? colors.primary : colors.border;
        const list = Array.isArray(answer) ? answer : [];
        return (
          <Pressable key={i} disabled={!onAnswer} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: on, disabled: !onAnswer }}
            accessibilityLabel={`${letter(i)}. ${o}${good ? ', correct answer' : bad ? ', your answer, wrong' : ''}`}
            onPress={() => onAnswer!(multi ? (on ? list.filter(x => x !== o) : [...list, o]) : o)}
            style={({ pressed }) => [s.row, st.option, { borderColor: tone, backgroundColor: good ? colors.successSoft : bad ? colors.dangerSoft : on ? colors.primarySoft : colors.white }, pressed && { opacity: 0.8 }]}>
            <View style={[st.letter, multi && { borderRadius: radius.md }, (on || good) && { backgroundColor: tone }]}>
              <Txt v="label" allowFontScaling={false} color={on || good ? colors.white : colors.muted}>{letter(i)}</Txt>
            </View>
            <Txt style={{ flex: 1 }}>{mathText(o)}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function AnswerUpload({ file, disabled, onChange }: { file: AnswerFile | null; disabled: boolean; onChange: (f: AnswerFile | null) => void }) {
  const [busy, setBusy] = useState(false);
  const choose = async () => {
    setBusy(true);
    try {
      const [f] = await pick({ type: [types.pdf] });
      if (f.type && f.type !== 'application/pdf') throw new Error('Choose a PDF file.');
      if (f.size && f.size > MAX_FILE) throw new Error('This PDF is larger than 10 MB. Scan it at a lower quality and try again.');
      const name = f.name || 'answers.pdf';
      const [copy] = await keepLocalCopy({ files: [{ uri: f.uri, fileName: name }], destination: 'documentDirectory' });
      if (copy.status !== 'success') throw new Error('The file could not be read. Please choose it again.');
      onChange({ uri: copy.localUri, name, size: f.size || 0 });
    } catch (e) {
      if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) toast.error(errorText(e));
    } finally { setBusy(false); }
  };
  return (
    <Section title="Your answers">
      {file ? (
        <Card style={[s.row, { gap: space.md }]}>
          <FileText size={size.iconLg} color={colors.primary} />
          <View style={{ flex: 1 }}><Txt v="label" numberOfLines={1}>{file.name}</Txt><Txt v="small" color={colors.muted}>{file.size ? `${(file.size / 1048576).toFixed(1)} MB · ` : ''}Ready to submit</Txt></View>
          <IconBtn icon={Trash2} label="Remove file" color={colors.danger} onPress={() => !disabled && onChange(null)} />
        </Card>
      ) : (
        <Pressable onPress={choose} disabled={busy || disabled} accessibilityRole="button" style={({ pressed }) => [st.upload, (pressed || busy) && { opacity: 0.6 }]}>
          <Upload size={size.iconLg} color={colors.primary} />
          <Txt v="label" color={colors.primary}>{busy ? 'Opening files' : 'Choose a PDF'}</Txt>
          <Txt v="small" color={colors.muted}>One file with answers to all questions, up to 10 MB</Txt>
        </Pressable>
      )}
    </Section>
  );
}
const Stat = ({ value, label }: { value: string; label: string }) => <Card style={{ flex: 1, alignItems: 'center', paddingHorizontal: space.sm }}><Txt v="title" color={colors.primary}>{value}</Txt><Txt v="small" color={colors.muted}>{label}</Txt></Card>;

const st = StyleSheet.create({
  clock: { gap: space.xs, backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: size.chip },
  review: { gap: space.sm, minHeight: size.controlSmall, paddingHorizontal: space.md, borderRadius: radius.pill },
  passage: { borderRadius: radius.md, backgroundColor: colors.primarySoft, padding: space.lg, marginBottom: space.lg },
  option: { gap: space.md, borderWidth: 1.5, borderRadius: radius.md, padding: space.md, minHeight: size.row },
  letter: { width: size.marker, height: size.marker, borderRadius: radius.pill, backgroundColor: colors.fill, alignItems: 'center', justifyContent: 'center' },
  cell: { width: size.control, height: size.control, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: -3, right: -3, width: 12, height: 12, borderRadius: radius.pill, backgroundColor: colors.amber, borderWidth: 2, borderColor: colors.white },
  key: { width: 16, height: 16, borderRadius: radius.sm },
  upload: { alignItems: 'center', gap: space.sm, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: radius.lg, backgroundColor: colors.primarySoft, padding: space.xl },
});
