import React, { useEffect } from 'react';
import { View } from 'react-native';
import { CheckCircle2, CircleAlert, FileUp, Loader } from 'lucide-react-native';
import { Bones, Card, Empty, Failed, Header, Pill, Screen, Txt, s } from '../components/ui';
import { apiGet } from '../lib/api';
import { formatDate, titleCase } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { colors, space } from '../theme';

const isDone = (x: any) => Number(x.evaluated || 0) === 1 || String(x.status).toUpperCase() === 'COMPLETED';
const isFailed = (x: any) => !isDone(x) && /FAIL|ERROR/i.test(x.status || '');

export function SubmissionsScreen({ navigation }: ScreenProps<'Submissions'>) {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoad<any[]>(async () => {
    const r = await apiGet('/admin/ai/mySubmissions');
    if (!r?.success) throw new Error(r?.message || 'Your submissions did not load.');
    return r.submissions || [];
  });
  const waiting = !!data?.some(x => !isDone(x) && !isFailed(x));
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(reload, 15000);
    return () => clearInterval(t);
  }, [waiting, reload]);

  return (
    <Screen header={<Header title="Written submissions" />} refreshing={refreshing} onRefresh={refresh}>
      {loading ? <Bones n={4} h={110} /> : error && !data ? <Failed message={error} onRetry={retry} /> : !data?.length ? (
        <Empty icon={FileUp} title="No submissions yet" text="Answer PDFs you upload in written tests are listed here while they're marked." />
      ) : (
        <View style={{ gap: space.md }}>
          {data.map(x => {
            const done = isDone(x);
            const failed = isFailed(x);
            const evals = Array.isArray(x.questionEvaluation) ? x.questionEvaluation : [];
            const marks = evals.reduce((n: number, q: any) => n + (Number(q?.marksAwarded) || 0), 0);
            return (
              <Card key={x.identifier || x.id} onPress={done && evals.length ? () => navigation.navigate('ResultDetail', {
                result: { testId: x.questionTitle, questionEvaluation: evals, totalMarks: x.totalMarks, suggestions: x.suggestions, creationTime: x.createdAt },
              }) : undefined}>
                <View style={[s.row, { gap: space.sm, alignItems: 'flex-start' }]}>
                  <View style={{ flex: 1 }}>
                    <Txt v="label">{titleCase(x.questionTitle)}</Txt>
                    <Txt v="small" color={colors.muted}>{[titleCase(x.subject), formatDate(x.createdAt, true)].filter(Boolean).join(' · ')}</Txt>
                  </View>
                  {done ? <Pill icon={CheckCircle2} text="Marked" color={colors.success} bg={colors.successSoft} />
                    : failed ? <Pill icon={CircleAlert} text="Problem" color={colors.danger} bg={colors.dangerSoft} />
                      : <Pill icon={Loader} text={/EVALUATING/i.test(x.status || '') ? 'Being marked' : 'In queue'} color={colors.amberText} bg={colors.amberSoft} />}
                </View>
                <Txt v="small" color={colors.muted} numberOfLines={1} style={{ marginTop: space.sm }}>{[x.originalFileName, x.isLate && 'Uploaded late'].filter(Boolean).join(' · ')}</Txt>
                {done && evals.length > 0 && <Txt v="label" style={{ marginTop: space.sm }}>{Number(marks.toFixed(2))} of {x.totalMarks} marks</Txt>}
                {failed && <Txt v="small" color={colors.danger} style={{ marginTop: space.sm }}>{x.errorMessage || 'Marking did not finish. Please contact support.'}</Txt>}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
