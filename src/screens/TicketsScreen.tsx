import React from 'react';
import { View } from 'react-native';
import { LifeBuoy } from 'lucide-react-native';
import { ISSUES } from '../components/ReportIssue';
import { Bones, Card, Empty, Failed, Header, Pill, Screen, Txt, s } from '../components/ui';
import { apiGet } from '../lib/api';
import { formatDate, parseDate, titleCase } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { colors, space } from '../theme';

const STATUS: Record<string, [string, string, string]> = {
  OPEN: ['Received', colors.primary, colors.primarySoft],
  INPROGRESS: ['Being looked at', colors.amberText, colors.amberSoft],
  RESOLVED: ['Fixed', colors.success, colors.successSoft],
  CLOSED: ['Closed', colors.muted, colors.track],
};

export function TicketsScreen() {
  const { data, error, loading, refreshing, refresh, retry } = useLoad<any[]>(async () => {
    const r = await apiGet('/api/ticket/get');
    if (!r?.success) throw new Error(r?.message || 'Your reports did not load.');
    return [...(r.ticketDtoList || [])].sort((a, b) => (parseDate(b.creationTime)?.getTime() || 0) - (parseDate(a.creationTime)?.getTime() || 0));
  });
  return (
    <Screen header={<Header title="Help and reports" />} refreshing={refreshing} onRefresh={refresh}>
      {loading ? <Bones n={4} h={110} /> : error && !data ? <Failed message={error} onRetry={retry} /> : !data?.length ? (
        <Empty icon={LifeBuoy} title="No reports yet" text="Spotted a mistake in a test? Tap the flag next to the question and you can follow the fix here." />
      ) : (
        <View style={{ gap: space.md }}>
          {data.map((t, i) => {
            const [label, fg, bg] = STATUS[String(t.ticketStatus || 'OPEN').toUpperCase().replace(/[\s_-]+/g, '')] || STATUS.OPEN;
            return (
              <Card key={t.identifier || i}>
                <View style={[s.row, { gap: space.sm, justifyContent: 'space-between' }]}>
                  <Txt v="label" style={{ flex: 1 }}>{ISSUES[t.issueType] || titleCase(t.issueType)}</Txt>
                  <Pill text={label} color={fg} bg={bg} />
                </View>
                <Txt style={{ marginTop: space.sm }}>{t.description}</Txt>
                <Txt v="small" color={colors.muted} style={{ marginTop: space.sm }}>{[t.questionId && `Question ${t.questionId}`, titleCase(t.examId), formatDate(t.creationTime)].filter(Boolean).join(' · ')}</Txt>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
