import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { CalendarClock, Users, Video } from 'lucide-react-native';
import { Bones, Btn, Card, Empty, Failed, Header, Pill, Screen, Section, Txt, s } from '../components/ui';
import { apiPost, errorText } from '../lib/api';
import { formatDate, rupees, titleCase } from '../lib/format';
import { pay } from '../lib/payments';
import { useLoad } from '../lib/useLoad';
import { useSession } from '../store/session';
import { toast } from '../store/toast';
import { colors, size, space } from '../theme';

export function ClassesScreen() {
  const { username, user } = useSession();
  const [paying, setPaying] = useState<string | null>(null);
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoad(async () => {
    const [b, e] = await Promise.all([apiPost('/api/batchApi/getUserClasses'), apiPost('/api/tutoringEnrollmentApi/getStudentAmount', { studentId: username })]);
    // the API answers with a blank entry for every batch the student is not in
    return { batches: ((b?.batches || b?.data?.batches || []) as any[]).filter(x => x?.startTime || x?.teacherId || x?.message), enrollments: (Array.isArray(e) ? e : e?.data || []) as any[] };
  });
  const payFor = async (e: any, key: string) => {
    setPaying(key);
    const ids = { subjectId: e.subjectId, teacherName: e.teacherName, slotTime: e.slotTime, batchId: e.batchId, tutoringPayment: true };
    try {
      const r = await pay({ username: username!, name: `${titleCase(e.subjectId)} tutoring`, payable: Number(e.amount), listPrice: Number(e.amount), contact: user?.phone, email: user?.email, order: ids, paid: ids, failed: ids });
      if (r === 'paid') { toast.success("Payment received. You're enrolled!"); reload(); }
    } catch (x) { toast.error(errorText(x)); } finally { setPaying(null); }
  };
  return (
    <Screen header={<Header title="My classes" />} refreshing={refreshing} onRefresh={refresh}>
      {loading ? <Bones n={3} h={150} /> : error && !data ? <Failed message={error} onRetry={retry} /> : !data?.batches.length && !data?.enrollments.length ? (
        <Empty icon={Users} title="No classes yet" text="When you join a tutoring batch, its timings and class link appear here." />
      ) : (
        <>
          {data.batches.map((b, i) => (
            <Card key={b.identifier || i} style={{ marginBottom: space.md }}>
              <Txt v="heading">{b.teacherId ? `Class with ${titleCase(b.teacherId)}` : 'Tutoring class'}</Txt>
              <View style={{ gap: space.sm, marginTop: space.sm }}>
                <Line icon={CalendarClock} text={[b.startTime, b.endTime].filter(Boolean).join(' to ')} />
              </View>
              {!!(b.startDate || b.endDate) && <Txt v="small" color={colors.muted} style={{ marginTop: space.sm }}>{[formatDate(b.startDate), formatDate(b.endDate)].filter(Boolean).join(' to ')}</Txt>}
              {/^https:/i.test(b.googleMeetingLink || '')
                ? <Btn title="Join class" icon={Video} onPress={() => Linking.openURL(b.googleMeetingLink).catch(() => toast.error('The class link could not be opened.'))} style={{ marginTop: space.lg }} />
                : <Txt v="note" color={colors.muted} style={{ marginTop: space.md }}>{b.message || 'Your teacher has not added the class link yet.'}</Txt>}
            </Card>
          ))}
          {data.enrollments.length > 0 && (
            <Section title="Enrolments">
              {data.enrollments.map((e, i) => {
                const key = `${e.batchId || e.subjectId}-${i}`;
                return (
                  <Card key={key} style={{ marginBottom: space.md }}>
                    <View style={[s.row, { gap: space.sm }]}><Txt v="heading" style={{ flex: 1 }}>{titleCase(e.subjectId)}</Txt>{!!e.tutoringStatus && <Pill text={titleCase(String(e.tutoringStatus).toLowerCase())} />}</View>
                    <Txt v="note" color={colors.muted} style={{ marginTop: space.xs }}>{[e.teacherName || 'Teacher not assigned yet', e.slotTime].filter(Boolean).join(' · ')}</Txt>
                    {e.allowPayment === true && !!e.amount && <Btn title={`Pay ${rupees(Number(e.amount))}`} loading={paying === key} disabled={!!paying && paying !== key} onPress={() => payFor(e, key)} style={{ marginTop: space.lg }} />}
                  </Card>
                );
              })}
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
const Line = ({ icon: Icon, text }: { icon: typeof Users; text: string }) => (text ? <View style={[s.row, { gap: space.sm }]}><Icon size={size.iconSm} color={colors.muted} /><Txt style={{ flex: 1 }}>{text}</Txt></View> : null);
