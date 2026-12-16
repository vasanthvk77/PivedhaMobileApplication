import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { Copy, History, MessageSquarePlus, SendHorizontal, Sparkles, Trash2 } from 'lucide-react-native';
import { Failed, IconBtn, Screen, Sheet, Txt, s, KeyboardSafe } from '../components/ui';
import { apiGet, apiPost, errorText } from '../lib/api';
import { track } from '../lib/analytics';
import { plainMath, timeAgo } from '../lib/format';
import { toast } from '../store/toast';
import { colors, font, radius, space } from '../theme';

type Msg = { id: string; text: string; mine: boolean; failed?: boolean };
type Chat = { id: string | number; title?: string; updatedAt?: string; createdAt?: string };
const IDEAS = ['Explain photosynthesis in simple words', 'How do I solve quadratic equations?', 'Give me a 7-day revision plan'];
let seq = 0;

export function AssistantScreen() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [limits, setLimits] = useState({ chats: 3, questions: 3 });
  const [active, setActive] = useState<Chat['id'] | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const list = useRef<FlatList<Msg>>(null);
  const current = useRef<Chat['id'] | null>(null);
  current.current = active;

  const openChat = useCallback(async (id: Chat['id'] | null) => {
    setActive(id); setHistory(false); setMsgs([]);
    if (id == null) return;
    try {
      const r = await apiGet(`/api/chat/conversations/${id}/messages`);
      if (current.current === id) setMsgs((r?.messages || []).map((m: any) => ({ id: `db-${m.id}`, text: m.content, mine: m.role === 1 })));
    } catch (e) { toast.error(errorText(e)); }
  }, []);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const r = await apiGet('/api/chat/conversations');
      const c: Chat[] = r?.conversations || [];
      setChats(c);
      setLimits(l => ({ chats: r?.maxConversations ?? l.chats, questions: r?.maxPairsPerConversation ?? l.questions }));
      setState('ready');
      if (c[0]) openChat(c[0].id);
    } catch (e) { setError(errorText(e)); setState('error'); }
  }, [openChat]);
  useEffect(() => { load(); track('pageView', '/Chat'); }, [load]);

  const full = msgs.filter(m => m.mine && !m.failed).length >= limits.questions;
  const newChat = () => {
    if (busy) return;
    if (chats.length >= limits.chats) { toast.info(`You can keep ${limits.chats} chats. Delete one to start another.`); setHistory(true); return; }
    openChat(null); // created on the server with the first question
  };
  const remove = (c: Chat) => Alert.alert('Delete this chat?', 'This cannot be undone.', [{ text: 'Keep', style: 'cancel' }, {
    text: 'Delete', style: 'destructive', onPress: async () => {
      try {
        const r = await apiPost(`/api/chat/conversations/${c.id}/delete`);
        if (!r?.success) throw new Error(r?.message || 'The chat was not deleted.');
        const rest = chats.filter(x => x.id !== c.id);
        setChats(rest);
        if (active === c.id) openChat(rest[0]?.id ?? null);
      } catch (e) { toast.error(errorText(e)); }
    },
  }]);

  const ask = async (question: string) => {
    const query = question.trim();
    if (!query || busy) return;
    if (full) { toast.info(`A chat holds ${limits.questions} questions. Start a new one to keep going.`); return; }
    if (active == null && chats.length >= limits.chats) { newChat(); return; }
    setBusy(true); setText('');
    const mine: Msg = { id: `m${++seq}`, text: query, mine: true };
    setMsgs(m => [...m, mine]);
    let answered = false;
    try {
      let id = active;
      if (id == null) {
        const c = await apiPost('/api/chat/conversations');
        if (!c?.success || !c.conversation) throw new Error(c?.message || 'A new chat could not be started.');
        id = c.conversation.id;
        setChats(x => [c.conversation, ...x]);
        setActive(id); current.current = id;
      }
      const r = await apiPost('/admin/ai/evaluateChatBot', { query }, { timeout: 120000 });
      if (!r?.answer) throw new Error(r?.message || 'No answer came back. Please try again.');
      answered = true;
      if (current.current === id) setMsgs(m => [...m, { id: `m${++seq}`, text: r.answer, mine: false }]);
      const saved = await apiPost(`/api/chat/conversations/${id}/messages`, {
        userContent: query, botContent: r.answer, model: r.model, tokenCount: r.total_tokens, inputTokens: r.input_tokens, outputTokens: r.output_tokens,
      });
      if (saved?.success && saved.conversation) setChats(x => x.map(c => (c.id === id ? saved.conversation : c)));
      else if (saved?.message) toast.error(saved.message);
    } catch (e) {
      toast.error(errorText(e));
      if (!answered) { setMsgs(m => m.filter(x => x.id !== mine.id)); setText(query); }
    } finally { setBusy(false); }
  };

  return (
    <KeyboardSafe>
      <Screen tab scroll={false} header={(
        <View style={[s.row, { paddingLeft: space.xl, paddingRight: space.sm, minHeight: 60 }]}>
          <Txt v="title" style={{ flex: 1 }} accessibilityRole="header">Ask AI</Txt>
          <IconBtn icon={History} label="Your chats" onPress={() => setHistory(true)} />
          <IconBtn icon={MessageSquarePlus} label="New chat" onPress={newChat} />
        </View>
      )}>
        {state === 'loading' ? <ActivityIndicator color={colors.primary} size="large" style={{ flex: 1 }} /> : state === 'error' ? <Failed message={error} onRetry={load} /> : (
          <FlatList showsVerticalScrollIndicator={false}
            ref={list} data={msgs} keyExtractor={m => m.id} keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: space.xl, gap: space.md, flexGrow: 1 }}
            onContentSizeChange={() => msgs.length && list.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={(
              <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 30 }}>
                <View style={st.spark}><Sparkles size={26} color={colors.primary} /></View>
                <Txt v="display" style={{ marginTop: space.lg }}>What are you stuck on?</Txt>
                <Txt color={colors.muted} style={{ marginTop: 4, marginBottom: space.xl }}>Ask about any subject. Each answer uses AI credits.</Txt>
                {IDEAS.map(i => <Pressable key={i} onPress={() => ask(i)} accessibilityRole="button" style={({ pressed }) => [st.idea, pressed && { opacity: 0.7 }]}><Txt v="label" color={colors.primary}>{i}</Txt></Pressable>)}
              </View>
            )}
            renderItem={({ item: m }) => (m.mine ? <View style={st.mine}><Txt color={colors.white}>{m.text}</Txt></View> : (
              <View style={st.bot}>
                <Rich text={m.text} />
                <Pressable hitSlop={10} accessibilityRole="button" onPress={() => { Clipboard.setString(m.text); toast.success('Answer copied'); }} style={[s.row, { gap: 6, marginTop: 10, alignSelf: 'flex-start' }]}>
                  <Copy size={15} color={colors.muted} /><Txt v="small" color={colors.muted}>Copy</Txt>
                </Pressable>
              </View>
            ))}
            ListFooterComponent={busy ? <View style={[st.bot, s.row, { gap: 10 }]}><ActivityIndicator color={colors.primary} /><Txt color={colors.muted}>Thinking it through</Txt></View> : undefined}
          />
        )}
        {state === 'ready' && (
          <View style={st.bar}>
            {full ? (
              <Pressable onPress={newChat} accessibilityRole="button" style={{ flex: 1, paddingVertical: 12 }}><Txt v="label" color={colors.primary}>This chat is full. Start a new one</Txt></Pressable>
            ) : (
              <>
                <TextInput value={text} onChangeText={setText} placeholder="Type your question" placeholderTextColor={colors.faint} accessibilityLabel="Your question" multiline style={st.input} />
                <IconBtn icon={SendHorizontal} label="Send" color={colors.white} bg={text.trim() && !busy ? colors.primary : colors.faint} onPress={() => ask(text)} />
              </>
            )}
          </View>
        )}
      </Screen>
      <Sheet open={history} onClose={() => setHistory(false)} title="Your chats">
        {chats.length === 0 && <Txt color={colors.muted} style={{ paddingBottom: space.xl }}>You haven't asked anything yet.</Txt>}
        {chats.map(c => (
          <View key={c.id} style={[s.row, { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <Pressable disabled={busy} onPress={() => openChat(c.id)} accessibilityRole="button" style={{ flex: 1, paddingVertical: 14 }}>
              <Txt v="label" numberOfLines={1} color={c.id === active ? colors.primary : colors.ink}>{c.title || 'New chat'}</Txt>
              <Txt v="small" color={colors.muted}>{timeAgo(c.updatedAt || c.createdAt)}</Txt>
            </Pressable>
            <IconBtn icon={Trash2} label="Delete chat" color={colors.danger} onPress={() => !busy && remove(c)} />
          </View>
        ))}
      </Sheet>
    </KeyboardSafe>
  );
}

/** Headings, bullets, bold and code from the model's Markdown. */
function Rich({ text }: { text: string }) {
  return (
    <View style={{ gap: 6 }}>
      {plainMath(text).split('\n').map((raw, i) => {
        const line = raw.trim();
        if (!line || /^[-*_]{3,}$/.test(line)) return null;
        const head = /^#{1,6}\s+(.*)/.exec(line);
        if (head) return <Txt key={i} v="heading" selectable style={{ marginTop: 6 }}>{inline(head[1])}</Txt>;
        const item = /^([-*•]|\d+[.)])\s+(.*)/.exec(line);
        if (item) return <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 2 }}><Txt color={colors.amber} style={{ fontFamily: font.bold }}>{/\d/.test(item[1]) ? item[1] : '•'}</Txt><Txt selectable style={{ flex: 1 }}>{inline(item[2])}</Txt></View>;
        return <Txt key={i} selectable>{inline(line)}</Txt>;
      })}
    </View>
  );
}
const inline = (t: string) => t.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) =>
  p.startsWith('**') && p.length > 4 ? <Txt key={i} style={{ fontFamily: font.bold }}>{p.slice(2, -2)}</Txt>
    : p.startsWith('`') && p.length > 2 ? <Txt key={i} style={{ fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 14 }}>{p.slice(1, -1)}</Txt> : p);

const st = StyleSheet.create({
  spark: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  idea: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: space.lg, marginBottom: 10 },
  mine: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.primary, borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: space.lg, paddingVertical: 11 },
  bot: { alignSelf: 'flex-start', maxWidth: '96%', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 20, borderBottomLeftRadius: 6, padding: space.lg },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, maxHeight: 120, minHeight: 44, borderRadius: 22, backgroundColor: colors.bg, paddingHorizontal: space.lg, paddingVertical: 10, fontFamily: font.regular, fontSize: 16, color: colors.ink },
});
