import { drop, read, write } from './storage';

// A browser has no secure keychain; the login is kept in localStorage, as the website does.
type Options = { service: string };
export async function getGenericPassword({ service }: Options) {
  const raw = read(service);
  return raw ? (JSON.parse(raw) as { username: string; password: string }) : false;
}
export async function setGenericPassword(username: string, password: string, { service }: Options) { write(service, JSON.stringify({ username, password })); return true; }
export async function resetGenericPassword({ service }: Options) { drop(service); return true; }
