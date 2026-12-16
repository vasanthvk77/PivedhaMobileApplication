import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { googleSignOut } from '../lib/google';
import { apiGet, apiPost, setApiToken, setSessionEndHandler } from '../lib/api';

export type User = {
  firstName: string; lastName: string; email: string; phone: string; standard: string; schoolInformation: string;
  profilePhoto: string | null; identifier: string; subscribed: boolean;
  /** false until the student has filled in name and class */
  profile: boolean;
};

const SERVICE = 'com.pivedha.session';

type State = {
  /** starting = reading the saved login and profile */
  phase: 'starting' | 'signedOut' | 'signedIn';
  username: string | null;
  token: string | null;
  user: User | null;
  start: () => Promise<void>;
  signIn: (token: string, username: string) => Promise<void>;
  loadUser: () => Promise<void>;
  signOut: (tellServer?: boolean) => Promise<void>;
};

function toUser(r: any): User {
  let email = r.email || '';
  let phone = r.phone || '';
  if (!email && !phone && r.identifier) {
    const id = String(r.identifier);
    if (id.includes('@')) email = id;
    else if (/^\d{10}$/.test(id.replace(/\D/g, ''))) phone = id;
  }
  return {
    firstName: r.firstName || '', lastName: r.lastName || '', email, phone, standard: r.standard || '',
    schoolInformation: r.schoolInformation || '', profilePhoto: r.profilePhoto || null, identifier: r.identifier || '',
    subscribed: !!r.subscribed, profile: r.profile !== false,
  };
}

export const useSession = create<State>((set, get) => ({
  phase: 'starting',
  username: null,
  token: null,
  user: null,

  start: async () => {
    const saved = await Keychain.getGenericPassword({ service: SERVICE }).catch(() => false as const);
    if (!saved) { set({ phase: 'signedOut' }); return; }
    setApiToken(saved.password);
    set({ username: saved.username, token: saved.password });
    await get().loadUser().catch(() => {}); // offline: still open the app, screens show their own retry
    if (get().token) set({ phase: 'signedIn' });
  },

  signIn: async (token, username) => {
    setApiToken(token);
    set({ username, token });
    await Keychain.setGenericPassword(username, token, { service: SERVICE }).catch(() => {});
    await get().loadUser().catch(() => {});
    if (get().token) set({ phase: 'signedIn' });
  },

  loadUser: async () => {
    const r = await apiGet('/getCurrentUser');
    if (r) set({ user: toUser(r) });
  },

  signOut: async (tellServer = true) => {
    if (tellServer) await apiGet('/api/analytics/logout', { timeout: 4000 }).catch(() => {});
    setApiToken(null);
    set({ phase: 'signedOut', username: null, token: null, user: null });
    await googleSignOut();
    await Keychain.resetGenericPassword({ service: SERVICE }).catch(() => {});
    await AsyncStorage.clear().catch(() => {}); // unfinished tests belong to this student
  },
}));

setSessionEndHandler(() => { useSession.getState().signOut(false); });

export const requestOtp = (username: string) => apiPost('/admin/userOtp/getOTP', { username });
export const verifyOtp = (username: string, otp: string) => apiPost('/admin/userOtp/validateOTP', { username, otp });
