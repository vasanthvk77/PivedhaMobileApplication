import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CreditCard, Sparkles } from 'lucide-react-native';
import { Accent, PlanGrid, PlanHeading, PricingCard, StatusPill } from '../components/PricingCard';
import { Bones, Btn, Chips, Empty, Failed, Header, Screen, Segments } from '../components/ui';
import { apiGet, apiPost, errorText } from '../lib/api';
import { formatDate, parseDate, rupees, titleCase, uniq } from '../lib/format';
import { pay } from '../lib/payments';
import { useLoad } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { useSession } from '../store/session';
import { toast } from '../store/toast';
import { radius, size, space } from '../theme';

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
      {loading ? <Bones n={3} h={260} /> : error && !data ? <Failed message={error} onRetry={retry} /> : tab === 'plans' ? (
        <>
          <View style={{ marginHorizontal: -space.lg, marginBottom: space.lg }}><Chips options={subjects} value={subject} onChange={setSubject} all="All subjects" label={titleCase} /></View>
          {!plans.length && <Empty icon={CreditCard} title="No plans available" text="Please check back soon." />}
          <View style={{ gap: space.xxl }}>
            {groups(plans).map(g => (
              <View key={g.title}>
                <PlanHeading title={g.title} note={g.note} />
                <PlanGrid>
                  {g.items.map(p => {
                    const off = p.discountPrice > 0 && p.discountPrice < p.price;
                    return (
                      <PricingCard
                        key={p.identifier} accent={isCombo(p) ? 'combo' : p.subjects?.length ? 'subject' : 'plain'}
                        tag={p.isCombo ? 'Multi subject combo' : p.isSubjectCombo ? 'Subject combo' : p.subjects?.length ? 'Subject plan' : 'Plan'}
                        name={nameOf(p)} price={rupees(p.discountPrice > 0 ? p.discountPrice : p.price)} was={off ? rupees(p.price) : undefined}
                        caption={p.durationDays > 365 ? 'Lifetime access' : p.durationDays ? `for ${p.durationDays} days` : titleCase(p.billingCycle)} save={off ? rupees(p.price - p.discountPrice) : undefined}
                        description={p.description || 'Full access to the study materials included in this plan.'} heading="Plan includes:" rows={planRows(p)}>
                        {p.isSubscribed
                          ? <StatusPill bought title="Purchased" note={p.subscriptionLifetime || !p.subscriptionEndDate ? 'Lifetime access' : `Active until ${formatDate(p.subscriptionEndDate)}`} />
                          : <Btn small kind="black" title="Buy Now" loading={paying === p.identifier} disabled={!!paying && paying !== p.identifier} onPress={() => buy(p, 'plan')} style={st.buy} />}
                      </PricingCard>
                    );
                  })}
                </PlanGrid>
              </View>
            ))}
          </View>
        </>
      ) : tab === 'credits' ? (
        <View>
          {!data?.credits.length ? <Empty icon={Sparkles} title="No credit packs right now" text="Please check back soon." /> : <PlanHeading title="Credit Packs" note="Credits are added to your account right after payment" />}
          <PlanGrid>{data?.credits.map(c => {
            const off = c.discountPrice > 0 && c.discountPrice < c.price;
            const price = rupees(off ? c.discountPrice : c.price);
            return (
              <PricingCard
                key={c.identifier} accent="subject" tag={off ? `${Math.round(((c.price - c.discountPrice) / c.price) * 100)}% OFF` : 'AI Credits'}
                name={nameOf(c)} price={price} was={off ? rupees(c.price) : undefined} caption={`${c.credits || 0} credits`} save={off ? rupees(c.price - c.discountPrice) : undefined}
                description={c.description && c.description !== c.shortDescription ? c.description : 'Use these credits to unlock powerful AI features.'}
                heading="Pack includes:" rows={[{ label: 'Pack', value: nameOf(c) }, { label: 'Credits', value: String(c.credits || 0) }, { label: 'Price', value: off ? `${price} (was ${rupees(c.price)})` : price }]}>
                <Btn small kind="black" title="Buy Credits" loading={paying === c.identifier} disabled={!!paying && paying !== c.identifier} onPress={() => buy(c, 'credits')} style={st.buy} />
              </PricingCard>
            );
          })}</PlanGrid>
        </View>
      ) : (
        <View>
          {!data?.mine.length
            ? <Empty icon={CreditCard} title="No plans yet" text="Plans you buy are listed here with their end dates." action="See plans" onAction={() => setTab('plans')} />
            : <PlanHeading title="My Subscriptions" note={`${data.mine.length} ${data.mine.length === 1 ? 'subscription' : 'subscriptions'} found`} />}
          <PlanGrid>{data?.mine.map((m, i) => {
            const x = stateOf(m);
            const paid = m.amount ?? m.planDto?.discountPrice;
            return (
              <PricingCard
                key={m.identifier || i} accent={x.accent} tag={x.tag} name={m.planName || titleCase(m.planIdentifier) || 'Subscription'}
                price={paid == null ? '' : paid > 0 ? rupees(paid) : 'Free'} caption={m.billingCycle ? `${titleCase(m.billingCycle)} billing` : m.lifetime ? 'One-time payment' : 'Amount paid'}
                description={x.text} heading="Subscription details:"
                rows={[
                  { label: 'Status', value: x.tag }, { label: 'Started', value: formatDate(m.startDate) },
                  ...(m.lifetime ? [] : [{ label: x.accent === 'expired' ? 'Expired' : 'Ends', value: formatDate(m.endDate) }]),
                  ...(m.resources?.length ? [{ label: 'Includes', value: m.resources.map(resource).join(', ') }] : []),
                ]}>
                <StatusPill title={x.pill} />
              </PricingCard>
            );
          })}</PlanGrid>
        </View>
      )}
    </Screen>
  );
}
const nameOf = (x: any) => x.plans || x.shortDescription || x.description || titleCase(x.identifier);
const isCombo = (p: any) => !!(p.isCombo || p.isSubjectCombo);

/** Same sections, in the same order, as the website's Plans page. */
function groups(plans: any[]) {
  const single = plans.filter(p => !isCombo(p));
  const first = (p: any) => [...p.subjects].sort()[0];
  return [
    { title: 'Subject Plans', note: 'Focus on individual subjects with detailed content', items: single.filter(p => p.subjects?.length).sort((a, b) => first(a).localeCompare(first(b))) },
    { title: 'Other Plans', note: 'Plans that are not tied to one subject', items: single.filter(p => !p.subjects?.length) },
    { title: 'Subject Combo Plans', note: 'Several chapters of one subject in a single plan', items: plans.filter(p => p.isSubjectCombo && !p.isCombo) },
    { title: 'Multi Subject Combo Plans', note: 'Get access to multiple subjects at a discounted price', items: plans.filter(p => p.isCombo) },
  ].filter(g => g.items.length);
}

const RESOURCES: Record<string, string> = { notes: 'Notes', questionpapers: 'Question Papers', answerkeys: 'Answer Keys', ebooks: 'E-Books', referencebook: 'Reference Books' };
const resource = (r: string) => RESOURCES[String(r).toLowerCase().replace(/[^a-z]/g, '')] || titleCase(r);

function planRows(p: any) {
  const list = (one: string, many: string, values: string[]) => (values.length ? [{ label: values.length > 1 ? many : one, value: values.map(titleCase).join(', ') }] : []);
  return [
    ...list('Class', 'Class', [p.standardName || p.standardId].filter(Boolean)),
    ...list('Subject', 'Subjects', p.subjects || []),
    ...(p.allChapters ? [{ label: 'Chapters', value: 'All chapters' }] : list('Chapter', 'Chapters', p.chapterNames || (p.chapterId ? [p.chapterId] : []))),
    ...(p.resources?.length ? [{ label: 'Includes', value: p.resources.map(resource).join(', ') }] : []),
    ...(p.features || []).filter(Boolean).map((f: string) => ({ value: f })),
  ];
}

/** How a subscription stands today, worded as on the website. */
function stateOf(m: any): { accent: Accent; tag: string; text: string; pill: string } {
  const open = 'You have access to everything in this plan.';
  if (m.lifetime) return { accent: 'lifetime', tag: 'Lifetime', text: open, pill: 'Lifetime access' };
  const now = Date.now();
  const start = parseDate(m.startDate)?.getTime();
  const end = parseDate(m.endDate);
  const status = String(m.subscriptionStatus || '').toUpperCase();
  const ends = formatDate(m.endDate);
  if (status === 'EXPIRED' || (end && now > end.getTime())) return { accent: 'expired', tag: 'Expired', text: `Expired on ${ends}. Renew to regain access.`, pill: `Expired ${ends}` };
  if (status !== 'ACTIVE' && start && now < start) return { accent: 'pending', tag: 'Pending', text: `Your plan starts on ${formatDate(m.startDate)}.`, pill: `Starts ${formatDate(m.startDate)}` };
  const pill = ends ? `Active until ${ends}` : 'Active';
  const days = end ? Math.ceil((new Date(end).setHours(23, 59, 59, 999) - now) / 864e5) : null;
  if (days !== null && days <= 3) return { accent: 'ending', tag: days <= 1 && new Date(end!).toDateString() === new Date().toDateString() ? 'Expires Today' : `${days} Day${days === 1 ? '' : 's'} Left`, text: `Expires on ${ends}.`, pill };
  return { accent: 'active', tag: 'Active', text: open, pill };
}

const st = StyleSheet.create({ buy: { minHeight: size.control, borderRadius: radius.pill } });
