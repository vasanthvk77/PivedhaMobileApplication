import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { BadgeCheck, Check, CreditCard, Sparkles } from 'lucide-react-native';
import { Bones, Btn, Card, Chips, Empty, Failed, Header, Pill, Screen, Segments, Txt, s } from '../components/ui';
import { apiGet, apiPost, errorText } from '../lib/api';
import { formatDate, parseDate, rupees, titleCase, uniq } from '../lib/format';
import { pay } from '../lib/payments';
import { useLoad } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { useSession } from '../store/session';
import { toast } from '../store/toast';
import { colors, space } from '../theme';

type Tab = 'plans' | 'credits' | 'mine';

export function PlansScreen({ route }: ScreenProps<'Plans'>) {
  const { username, user, loadUser } = useSession();
  const [tab, setTab] = useState<Tab>(route.params?.tab || 'plans');
  const [subject, setSubject] = useState('');
  const [paying, setPaying] = useState<string | null>(null);
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoad(async () => {
    const [p, c, m] = await Promise.all([
      apiPost('/api/planApi/get', { username }), apiPost('/api/AiCreditsApi/get', { username }), apiGet('/api/subscription/get'),
    ]);
    return { plans: (p?.planDtoList || []) as any[], credits: ((c?.aiCreditsDtos || []) as any[]).filter(x => !x.isSubscribed), mine: (m?.subscriptionDtoList || []) as any[] };
  });
  const subjects = useMemo(() => uniq((data?.plans || []).flatMap(p => p.subjects || [])).sort(), [data]);
  const plans = (data?.plans || []).filter(p => !subject || p.subjects?.includes(subject));

  const buy = async (item: any, kind: 'plan' | 'credits') => {
    const payable = item.discountPrice > 0 && (kind === 'plan' || item.discountPrice < item.price) ? item.discountPrice : item.price;
    const id = item.identifier;
    setPaying(id);
    try {
      const r = await pay({
        username: username!, name: nameOf(item), payable, listPrice: item.price, contact: user?.phone, email: user?.email,
        ...(kind === 'plan'
          ? { order: { planId: id }, paid: { planIdentifier: id }, failed: { planId: id } }
          : { order: { identifier: id, AiCreditsId: id }, paid: { aICreditsIdentifier: id }, failed: { aiCreditsId: id } }),
      });
      if (r === 'cancelled') return;
      toast.success(kind === 'plan' ? `${nameOf(item)} is active. Happy learning!` : `${item.credits} AI credits added`);
      reload(); loadUser().catch(() => {});
      if (kind === 'plan') setTab('mine');
    } catch (e) { toast.error(errorText(e)); } finally { setPaying(null); }
  };

  return (
    <Screen header={<Header title="Plans" />} refreshing={refreshing} onRefresh={refresh}>
      <Segments value={tab} onChange={setTab} options={[{ value: 'plans', label: 'Plans' }, { value: 'credits', label: 'AI credits' }, { value: 'mine', label: 'My plans' }]} />
      <View style={{ height: space.lg }} />
      {loading ? <Bones n={3} h={200} /> : error && !data ? <Failed message={error} onRetry={retry} /> : tab === 'plans' ? (
        <>
          <View style={{ marginHorizontal: -space.xl, marginBottom: space.sm }}><Chips options={subjects} value={subject} onChange={setSubject} all="All subjects" label={titleCase} /></View>
          {!plans.length && <Empty icon={CreditCard} title="No plans available" text="Please check back soon." />}
          <View style={{ gap: space.lg }}>
            {plans.map(p => (
              <Card key={p.identifier} style={p.isSubscribed && { borderColor: colors.success }}>
                <View style={[s.row, { gap: 8, alignItems: 'flex-start' }]}>
                  <View style={{ flex: 1 }}>
                    <Txt v="heading">{nameOf(p)}</Txt>
                    <Txt v="small" color={colors.muted}>{[p.standardName || titleCase(p.standardId), ...(p.subjects || []).map(titleCase)].filter(Boolean).join(' · ')}</Txt>
                  </View>
                  {p.isSubscribed ? <Pill icon={BadgeCheck} text="Active" color={colors.success} bg={colors.successSoft} /> : p.isCombo && <Pill text="Combo" color="#8A4E00" bg={colors.amberSoft} />}
                </View>
                <Price item={p} per={p.durationDays ? `for ${p.durationDays} days` : titleCase(p.billingCycle).toLowerCase()} />
                {!!p.description && p.description !== nameOf(p) && <Txt color={colors.muted} style={{ marginTop: 6 }}>{p.description}</Txt>}
                <View style={{ gap: 8, marginTop: space.md }}>
                  {((p.features?.length ? p.features : (p.resources || []).map(titleCase)) as string[]).filter(Boolean).map((f, i) => (
                    <View key={i} style={{ flexDirection: 'row', gap: 10 }}><Check size={18} color={colors.success} strokeWidth={2.6} /><Txt style={{ flex: 1 }}>{f}</Txt></View>
                  ))}
                </View>
                {p.isSubscribed
                  ? <Txt v="small" color={colors.success} style={{ marginTop: space.lg }}>{p.subscriptionLifetime ? 'Yours for good' : p.subscriptionEndDate ? `Active until ${formatDate(p.subscriptionEndDate)}` : 'You have this plan'}</Txt>
                  : <Btn title={`Pay ${rupees(p.discountPrice > 0 ? p.discountPrice : p.price)}`} loading={paying === p.identifier} disabled={!!paying && paying !== p.identifier} onPress={() => buy(p, 'plan')} style={{ marginTop: space.lg }} />}
              </Card>
            ))}
          </View>
        </>
      ) : tab === 'credits' ? (
        <View style={{ gap: space.md }}>
          <Txt color={colors.muted}>Credits are used when you ask the AI a question.</Txt>
          {!data?.credits.length && <Empty icon={Sparkles} title="No credit packs right now" text="Please check back soon." />}
          {data?.credits.map(c => (
            <Card key={c.identifier}>
              <View style={[s.row, { gap: space.md }]}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' }}><Sparkles size={24} color={colors.primary} /></View>
                <View style={{ flex: 1 }}><Txt v="title">{c.credits} credits</Txt><Txt v="small" color={colors.muted}>{nameOf(c)}</Txt></View>
              </View>
              <Price item={c} />
              <Btn title={`Pay ${rupees(c.discountPrice > 0 && c.discountPrice < c.price ? c.discountPrice : c.price)}`} loading={paying === c.identifier} disabled={!!paying && paying !== c.identifier} onPress={() => buy(c, 'credits')} style={{ marginTop: space.md }} />
            </Card>
          ))}
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          {!data?.mine.length && <Empty icon={CreditCard} title="No plans yet" text="Plans you buy are listed here with their end dates." action="See plans" onAction={() => setTab('plans')} />}
          {data?.mine.map((m, i) => {
            const ended = !m.lifetime && (parseDate(m.endDate)?.getTime() ?? Infinity) < Date.now();
            return (
              <Card key={m.identifier || i}>
                <View style={[s.row, { gap: 8 }]}>
                  <Txt v="heading" style={{ flex: 1 }}>{m.planName || titleCase(m.planIdentifier)}</Txt>
                  <Pill text={ended ? 'Ended' : titleCase((m.subscriptionStatus || 'Active').toLowerCase())} color={ended ? colors.muted : colors.success} bg={ended ? colors.track : colors.successSoft} />
                </View>
                <Txt color={colors.muted} style={{ marginTop: 6 }}>{m.lifetime ? `Since ${formatDate(m.startDate)}` : [formatDate(m.startDate), formatDate(m.endDate)].filter(Boolean).join(' to ')}</Txt>
                {m.amount != null && <Txt v="small" color={colors.muted} style={{ marginTop: 2 }}>Paid {rupees(m.amount)}</Txt>}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
const nameOf = (x: any) => x.plans || x.shortDescription || x.description || titleCase(x.identifier);
function Price({ item, per }: { item: any; per?: string }) {
  const off = item.discountPrice > 0 && item.discountPrice < item.price;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginTop: space.md }}>
      <Txt v="display" color={colors.primary}>{rupees(item.discountPrice > 0 ? (off || per ? item.discountPrice : item.price) : item.price)}</Txt>
      {off && <Txt color={colors.faint} style={{ textDecorationLine: 'line-through' }} accessibilityLabel={`Usual price ${rupees(item.price)}`}>{rupees(item.price)}</Txt>}
      {!!per && <Txt color={colors.muted}>{per}</Txt>}
    </View>
  );
}
