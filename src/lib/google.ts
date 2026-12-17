import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { GOOGLE_WEB_CLIENT_ID } from '../config';
import { apiPost } from './api';

let ready = false;
function setUp() {
  if (ready) return;
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  ready = true;
}

/** Opens Google's account picker, then signs in to PiVedha with Google's ID token, which the backend verifies (same call as the website). Null = closed by the student. */
export async function googleSignIn(): Promise<{ token: string; username: string } | null> {
  setUp();
  let email: string;
  let idToken: string | null;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await GoogleSignin.signIn();
    if (!isSuccessResponse(r)) return null;
    email = r.data.user.email;
    idToken = r.data.idToken;
  } catch (e) {
    const code = isErrorWithCode(e) ? String(e.code) : '';
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) return null;
    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Google Play services is missing or out of date on this phone. Use your phone number instead.');
    // 10 = DEVELOPER_ERROR: no Android client in Google Cloud for this package name and signing key
    if (code === '10' && __DEV__) throw new Error('Google sign-in is not set up for this app yet. See "Google sign-in" in README.md.');
    throw new Error('Google sign-in did not work. Please try again or use your phone number.');
  }
  const r = await apiPost('/auth/google', { idToken });
  if (!r?.token) {
    await googleSignOut(); // so another account can be picked
    throw new Error(r?.message || 'Google sign-in did not work. Please try again.');
  }
  return { token: r.token, username: email };
}

/** Forgets the chosen account, so the next sign-in shows the picker again. */
export async function googleSignOut() {
  try { setUp(); await GoogleSignin.signOut(); } catch { /* not signed in with Google */ }
}
