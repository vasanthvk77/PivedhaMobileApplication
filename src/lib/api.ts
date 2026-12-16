import { API_URL } from '../config';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

let token: string | null = null;
let onSessionEnd: (() => void) | null = null;
export const setApiToken = (t: string | null) => { token = t; };
export const setSessionEndHandler = (fn: () => void) => { onSessionEnd = fn; };

type Options = { timeout?: number };

async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown, { timeout = 30000 }: Options = {}): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  const sentToken = token;
  let res: Response;
  let text: string;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    text = await res.text();
  } catch {
    throw new ApiError(
      ctrl.signal.aborted ? 'The server took too long to answer. Please try again.' : "Can't reach PiVedha. Check your internet connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }

  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }

  if (!res.ok) {
    // 401 = token expired or invalid; 403 = the backend's answer to an unauthenticated call. The website signs out on both.
    if ((res.status === 401 || res.status === 403) && sentToken && sentToken === token) onSessionEnd?.();
    throw new ApiError(data?.message || `Something went wrong (${res.status}). Please try again.`, res.status);
  }
  return data as T;
}

export const apiGet = <T = any>(path: string, o?: Options) => request<T>('GET', path, undefined, o);
export const apiPost = <T = any>(path: string, body: unknown = {}, o?: Options) => request<T>('POST', path, body, o);
export const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
