import { Platform } from 'react-native';

/**
 * Backend address.
 *  - Debug: the API on your own PC (Pivedha.Api, port 8083). Android (USB phone or emulator) reaches it after
 *    `adb reverse tcp:8083 tcp:8083`; run that again each time the phone is reconnected.
 *    Without USB, set DEV_HOST to the PC's Wi-Fi address, e.g. '192.168.1.20'.
 *  - Release: the live API.
 */
const DEV_HOST = 'localhost';

/** In the browser, calls go through the dev server (see the proxy in web/vite.config.mjs). */
const DEV_URL = Platform.OS === 'web' ? `${(globalThis as any).location?.origin}/backend` : `http://${DEV_HOST}:8083`;

export const API_URL = __DEV__ ? DEV_URL : 'https://api.pivedha.com';

/** Study activity is tracked by website address ("Continue learning" reads it), so the app reports the same paths. */
export const WEB_URL = 'https://pivedha.com';

/** Native STOMP endpoint of the backend (no SockJS). */
export const WS_URL = `${API_URL.replace(/^http/, 'ws')}/ws-student-native`;

/** The website's Google client (public, not a secret). Android also needs its own client in the same Google Cloud project: see README.md. */
export const GOOGLE_WEB_CLIENT_ID = '573348385981-1eav6mgaj4qjdctc9cv17263fppdlj7n.apps.googleusercontent.com';

/** Files saved by a local backend point at "localhost", which on a phone is the phone itself. */
export function fileUrl(url?: string | null) {
  if (!url) return null;
  if (/^(data|file|content):/.test(url)) return url;
  if (!/^https?:/i.test(url)) return `${API_URL}/${url.replace(/^\/+/, '')}`;
  return __DEV__ ? url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, API_URL) : url;
}
