import { Client, ReconnectionTimeMode } from '@stomp/stompjs';
import { create } from 'zustand';
import { WS_URL } from '../config';
import { apiGet, errorText } from '../lib/api';
import { toast } from './toast';

export type Notice = { id: string; type: string; title: string; message: string; target: string | null; read: boolean; at: string };

const toNotice = (n: any): Notice => ({
  id: String(n.identifier), type: String(n.type || '').toUpperCase().replace(/\s+/g, '_'), title: n.title || '', message: n.message || '',
  target: n.dataIdentifier || null, read: !!(n.isRead || n.read), at: n.createdAt || n.creationTime || n.timestamp || new Date().toISOString(),
});

type State = {
  items: Notice[]; error: string | null; loaded: boolean;
  load: () => Promise<void>; markRead: (id: string) => void; markAllRead: () => void;
  connect: (token: string, username: string) => void; disconnect: () => void;
};

let client: Client | null = null;
/** "Read" is only accepted over the socket; returns false when it is down. */
const send = (body: object) => {
  if (!client?.connected) return false;
  client.publish({ destination: '/app/notifications/read', body: JSON.stringify(body) });
  return true;
};

export const useNotifications = create<State>((set, get) => ({
  items: [], error: null, loaded: false,
  load: async () => {
    try {
      const r = await apiGet('/api/notification/get');
      const list = Array.isArray(r) ? r : r?.data;
      set({ items: (list || []).map(toNotice), error: null, loaded: true });
    } catch (e) {
      set({ error: errorText(e), loaded: true });
    }
  },
  markRead: id => {
    send({ identifier: id, action: 'READ' });
    set({ items: get().items.map(n => (n.id === id ? { ...n, read: true } : n)) });
  },
  markAllRead: () => {
    if (!send({ action: 'READ_ALL' })) { toast.error("You're offline. Try again when you're connected."); return; }
    set({ items: get().items.map(n => ({ ...n, read: true })) });
  },
  connect: (token, username) => {
    client?.deactivate();
    client = new Client({
      brokerURL: WS_URL,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000, reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL, maxReconnectDelay: 5 * 60000, heartbeatIncoming: 10000, heartbeatOutgoing: 10000,
      // React Native's WebSocket drops the trailing NULL of text frames
      forceBinaryWSFrames: true, appendMissingNULLonIncoming: true,
      onConnect: () => {
        client?.subscribe(`/topic/notifications/${username}`, m => {
          try {
            const n = { ...toNotice(JSON.parse(m.body)), read: false };
            if (!get().items.some(x => x.id === n.id)) set({ items: [n, ...get().items] });
          } catch { /* ignore a malformed message */ }
        });
      },
    });
    client.activate();
  },
  disconnect: () => { client?.deactivate(); client = null; set({ items: [], loaded: false, error: null }); },
}));
