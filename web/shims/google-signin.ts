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
    // Google gives a web page an ID token only through its own button, so that button is shown on top of the page.
    const gid = (window as any).google.accounts.id;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)';
    const button = box.appendChild(document.createElement('div'));
    document.body.append(box);
    try {
      const idToken = await new Promise<string>((resolve, reject) => {
        box.onclick = e => { if (e.target === box) reject(fail(statusCodes.SIGN_IN_CANCELLED)); };
        gid.initialize({ client_id: clientId, callback: (r: { credential: string }) => resolve(r.credential) });
        gid.renderButton(button, { size: 'large', text: 'continue_with' });
      });
      const part = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return { type: 'success', data: { idToken, user: { email: JSON.parse(atob(part)).email as string } } };
    } finally { box.remove(); }
  },
};
