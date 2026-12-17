import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Check, ChevronLeft, ChevronRight, Undo2 } from 'lucide-react-native';
import { Bar, Btn, Failed, Header, IconBtn, Screen, Txt, s } from '../components/ui';
import { API_URL } from '../config';
import { apiPost, errorText } from '../lib/api';
import { KINDS, listTopics, topicNumbers, trackedProgress } from '../lib/resources';
import { topicPage } from '../lib/topicHtml';
import { isProtected, sectionOf, useProtect } from '../protect';
import { useLoad } from '../lib/useLoad';
import { ScreenProps } from '../navigation/types';
import { toast } from '../store/toast';
import { colors, space } from '../theme';

export function ReaderScreen({ route, navigation }: ScreenProps<'Reader'>) {
  const { kind, id, topicId } = route.params;
  const [activeId, setActiveId] = useState(topicId);
  const section = route.params.section || sectionOf(kind);
  useProtect(section);
  const [marking, setMarking] = useState(false);
  const list = useLoad(async () => {
    const r = await listTopics(kind, id);
    if (!r) throw new Error('These topics are no longer available.');
    return r;
  });
  // always fetched fresh, so re-published content shows up
  const topic = useLoad<string>(async () => {
    const r = await apiPost('/api/contentTopicApi/get', { identifier: activeId });
    if (!r?.success || !r.topic) throw new Error(r?.message || 'This topic could not be opened.');
    return topicPage(r.topic.contentHtml || '', !isProtected(section));
  }, activeId);

  const topics = useMemo(() => list.data?.topics || [], [list.data]);
  const index = topics.findIndex(t => t.identifier === activeId);
  const active = topics[index];
  const parent = topics.find(t => t.identifier === active?.parentIdentifier);
  const numbers = useMemo(() => topicNumbers(topics), [topics]);
  const next = topics[index + 1];
  const progress = trackedProgress(topics);

  useEffect(() => { if (list.data && !list.data.isEnabled) navigation.replace('Plans'); }, [list.data, navigation]);

  const setDone = async (done: boolean) => {
    setMarking(true);
    try {
      const r = await apiPost('/api/contentTopicApi/markDone', { identifier: activeId, done });
      if (!r?.success) throw new Error(r?.message || 'Your progress was not saved.');
      list.setData(d => d && { ...d, topics: d.topics.map(t => (t.identifier === activeId ? { ...t, completed: done } : t)) });
      if (!done) return;
      if (next) setActiveId(next.identifier);
      else { toast.success('You have finished this chapter!'); navigation.goBack(); }
    } catch (e) { toast.error(errorText(e)); } finally { setMarking(false); }
  };

  const toggle = active?.tracked;
  return (
    <Screen
      scroll={false}
      header={(
        <View style={{ backgroundColor: colors.white }}>
          <Header title={parent?.title || KINDS[kind].one} right={topics.length > 0 ? <Txt v="small" color={colors.muted} style={{ paddingRight: space.md }}>{index + 1} of {topics.length}</Txt> : null} />
          {progress.total > 0 && <Bar value={progress.percent} color={colors.amber} h={3} />}
        </View>
      )}
      footer={active && (
        <View style={[s.row, { gap: space.sm }]}>
          <IconBtn icon={ChevronLeft} label="Previous topic" bg={index > 0 ? colors.primarySoft : colors.fill} color={index > 0 ? colors.primary : colors.faint} onPress={() => index > 0 && setActiveId(topics[index - 1].identifier)} />
          {toggle && !active.completed ? <Btn title="Mark as done" icon={Check} loading={marking} onPress={() => setDone(true)} style={{ flex: 1 }} />
            : toggle ? <Btn title="Done. Undo?" kind="soft" icon={Undo2} loading={marking} onPress={() => setDone(false)} style={{ flex: 1 }} />
              : <Btn title={next ? 'Next topic' : 'Finish'} onPress={() => (next ? setActiveId(next.identifier) : navigation.goBack())} style={{ flex: 1 }} />}
          <IconBtn icon={ChevronRight} label="Next topic" bg={next ? colors.primarySoft : colors.fill} color={next ? colors.primary : colors.faint} onPress={() => next && setActiveId(next.identifier)} />
        </View>
      )}>
      {active && (
        <View style={{ backgroundColor: colors.white, paddingHorizontal: space.lg, paddingTop: space.lg }}>
          <Txt v="title" accessibilityRole="header">{numbers.get(active.identifier)}  {active.title}</Txt>
        </View>
      )}
      {topic.loading || list.loading ? <View style={{ flex: 1, backgroundColor: colors.white, justifyContent: 'center' }}><ActivityIndicator color={colors.primary} size="large" /></View>
        : topic.error || list.error ? <Failed message={(topic.error || list.error)!} onRetry={() => { topic.retry(); list.retry(); }} /> : (
          <WebView
            key={activeId}
            source={{ html: topic.data || '', baseUrl: API_URL }}
            originWhitelist={['*']}
            textInteractionEnabled={!isProtected(section)} javaScriptEnabled={false} domStorageEnabled={false} allowFileAccess={false} setSupportMultipleWindows={false}
            style={{ flex: 1, backgroundColor: colors.white }}
            onShouldStartLoadWithRequest={r => {
              // the page itself loads here; a tapped link opens in the browser
              if (r.url === 'about:blank' || r.url.replace(/\/$/, '') === API_URL || r.url.startsWith('data:')) return true;
              if (/^https?:/i.test(r.url)) Linking.openURL(r.url).catch(() => {});
              return false;
            }}
          />
        )}
    </Screen>
  );
}
