import React from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Award, BellOff, BookOpen, CheckCheck, ClipboardCheck, LifeBuoy, LucideIcon } from 'lucide-react-native';
import { Bones, Card, Empty, Failed, Header, IconBtn, Screen, Txt, s } from '../components/ui';
import { timeAgo } from '../lib/format';
import { Kind } from '../lib/resources';
import { Nav, useNav } from '../navigation/types';
import { Notice, useNotifications } from '../store/notifications';
import { colors, radius, size, space } from '../theme';

/** Same targets as the website's notification panel. */
function target(n: Notice): { icon: LucideIcon; open?: (nav: Nav) => void } {
  const study = (kind: Kind) => ({
    icon: BookOpen,
    open: (nav: Nav) => {
      if (n.target) nav.navigate('Detail', { kind, id: n.target });
      else nav.navigate('Library', kind === 'qp' || kind === 'ak' ? { group: 'previous', kind } : { group: kind });
    },
  });
  if (/TICKET/.test(n.type)) return { icon: LifeBuoy, open: nav => nav.navigate('Tickets') };
  if (/RESULT|EVALUATION/.test(n.type)) return { icon: Award, open: nav => nav.navigate('Results') };
  if (/REFERENCE/.test(n.type)) return study('reference');
  if (/EBOOK/.test(n.type)) return study('ebooks');
  if (/QUESTION_PAPER/.test(n.type)) return study('qp');
  if (/ANSWER_?KEY/.test(n.type)) return study('ak');
  if (/NOTE/.test(n.type)) return study('notes');
  if (/SYLLABUS/.test(n.type)) return study('syllabus');
  return { icon: ClipboardCheck, open: nav => (n.target ? nav.navigate('TakeTest', { id: n.target }) : nav.navigate('Tabs', { screen: 'Tests' })) };
}

export function NotificationsScreen() {
  const nav = useNav();
  const { items, loaded, error, load, markRead, markAllRead } = useNotifications();
  const [refreshing, setRefreshing] = React.useState(false);
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  return (
    <Screen scroll={false} header={<Header title="Notifications" right={items.some(n => !n.read) ? <IconBtn icon={CheckCheck} label="Mark all as read" color={colors.primary} onPress={markAllRead} /> : null} />}>
      {!loaded ? <View style={{ padding: space.lg }}><Bones /></View> : error && !items.length ? <Failed message={error} onRetry={load} /> : (
        <FlatList showsVerticalScrollIndicator={false}
          data={items} keyExtractor={n => n.id} contentContainerStyle={{ padding: space.lg, paddingTop: space.sm, gap: space.md, paddingBottom: space.xxxl }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
          ListEmptyComponent={<Empty icon={BellOff} title="Nothing new" text="We'll tell you about new notes, tests and results." />}
          renderItem={({ item: n }) => {
            const t = target(n);
            return (
              <Card onPress={() => { if (!n.read) markRead(n.id); t.open?.(nav); }} label={`${n.read ? '' : 'Unread. '}${n.title}. ${n.message}`} style={[s.row, { gap: space.md, alignItems: 'flex-start' }, n.read && { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0 }]}>
                <View style={{ width: size.avatar, height: size.avatar, borderRadius: radius.pill, backgroundColor: n.read ? colors.track : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><t.icon size={size.iconMd} color={n.read ? colors.muted : colors.primary} /></View>
                <View style={{ flex: 1 }}>
                  <Txt v="label">{n.title}</Txt>
                  {!!n.message && <Txt v="small" color={colors.muted} numberOfLines={3}>{n.message}</Txt>}
                  <Txt v="tiny" color={colors.muted} style={{ marginTop: space.xs }}>{timeAgo(n.at)}</Txt>
                </View>
                {!n.read && <View style={{ width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.amber, marginTop: space.sm }} />}
              </Card>
            );
          }}
        />
      )}
    </Screen>
  );
}
