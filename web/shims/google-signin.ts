import { loadScript } from './script';

const SRC = 'https://accounts.google.com/gsi/client';
export const statusCodes = { SIGN_IN_CANCELLED: 'cancelled', IN_PROGRESS: 'in_progress', PLAY_SERVICES_NOT_AVAILABLE: 'no_play_services' };
export const isErrorWithCode = (e: unknown): e is Error & { code: string } => e instanceof Error && 'code' in e;
export const isSuccessResponse = (r: { type: string }) => r.type === 'success';

loadScript(SRC).catch(() => {}); // early, so the sign-in window opens straight from the tap and is not blocked
let clientId = '';
const fail = (code: string) => Object.assign(new Error(code), { code });

/** Google's sign-in window, with the website's client. The page's address must be listed under that client's "Authorised JavaScript origins". */
export const GoogleSignin = {
  configure: (o: { webClientId: string }) => { clientId = o.webClientId; },
  hasPlayServices: async () => true,
  signOut: async () => null,
  async signIn() {
    await loadScript(SRC);
    const token = await new Promise<string>((resolve, reject) => {
      (window as any).google.accounts.oauth2.initTokenClient({
        client_id: clientId, scope: 'openid email profile', prompt: 'select_account',
        callback: (r: any) => (r.access_token ? resolve(r.access_token) : reject(fail(r.error === 'access_denied' ? statusCodes.SIGN_IN_CANCELLED : String(r.error)))),
        error_callback: (e: any) => reject(fail(e?.type === 'popup_closed' ? statusCodes.SIGN_IN_CANCELLED : String(e?.type))),
      }).requestAccessToken();
    });
    const u = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
    if (!u.email) throw fail('no_email');
    return { type: 'success', data: { user: { email: u.email as string } } };
  },
};
