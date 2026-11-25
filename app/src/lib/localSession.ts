import type { User } from '../store';

/**
 * Showcase session.
 *
 * The app is being shared over rotating tunnels, so the API can be briefly
 * unreachable while someone is trying to get in. Rather than showing a
 * "network error" at the door, the front end accepts any credentials locally
 * and opens the app with this profile. Screens that need live data still ask
 * the API and show their own empty states when it is down.
 */
export const LOCAL_TOKEN = 'local-showcase-session';

export function localUser(email?: string | null, name?: string | null): User {
  const handle = email ? String(email).split('@')[0] : 'Guest';
  return {
    id: 0,
    name: (name && name.trim()) || handle,
    email: email ? String(email).trim().toLowerCase() : 'guest@joyministries.local',
    phone: null,
    role: 'member',
    campus_id: 1,
    ministries: [],
  };
}

export const isLocalToken = (token: string | null | undefined) => token === LOCAL_TOKEN;
