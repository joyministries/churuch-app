import Constants from 'expo-constants';
import { useAuthStore } from '../store';

const ENV = Constants.expoConfig?.extra ?? {};
const RAW_BASE = process.env.EXPO_PUBLIC_API_BASE ?? ENV.API_BASE;
/**
 * An empty base means "same origin": the web build is served by the API itself,
 * so the app and the API share one tunnel and login can never point at a dead
 * host. Native builds fall back to the local dev port.
 */
export const API_BASE = RAW_BASE === undefined ? 'http://localhost:38799' : RAW_BASE;

/**
 * The session token lives in the auth store (persisted), so requests just read
 * it. `setToken` stays as an escape hatch for scripts and tests.
 */
let overrideToken: string | null = null;

export function setToken(t: string | null) { overrideToken = t; }
export function getToken() { return overrideToken ?? useAuthStore.getState().token; }

function headers(extra: Record<string,string> = {}) {
  const h: Record<string,string> = { 'Content-Type': 'application/json', ...extra };
  const token = getToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function api<T>(path: string, opts: { method?: string; body?: any; signal?: AbortSignal } = {}): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    method: opts.method ?? 'GET',
    headers: headers(),
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let message = `Request failed (${res.status})`;
    try {
      const parsed = JSON.parse(text);
      message = parsed.error || parsed.message || message;
    } catch {
      if (text) message = text;
    }
    throw new Error(message);
  }
  return res.json();
}

export function mock<T>(data: T): T { return data; }

export default api;