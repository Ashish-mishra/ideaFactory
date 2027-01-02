import { INTEREST_API, SITE_URL } from '@/lib/site';

export interface WishItem { id?: string; name: string; ref?: string; url?: string; price?: number; note?: string }
export interface Wishlist { id: string; title: string; occasion: string; date: string; note: string; items: WishItem[] }
export interface PublicWishlist extends Wishlist { taken: string[] }
export interface MyWishlist extends Wishlist { showTaken: boolean; rev: string; taken?: string[] }
export interface ListKey { id: string; key: string; title: string }

export const MAX_ITEMS = 50;
export const publicUrl = (id: string) => `${SITE_URL}/wishlist/?id=${id}`;
/** The key sits after the #, which browsers never send to a server or to sites you click through to. */
export const editPath = (l: { id: string; key: string }) => `/wishlists/edit/#${l.id}.${l.key}`;

export class WishlistError extends Error {
  constructor(message: string, public status: number, public taken?: string[]) { super(message); }
}

async function request<T>(path: string, body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${INTEREST_API}${path}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  } catch {
    throw new WishlistError('Could not connect. Check your connection and try again.', 0);
  }
  const d = await res.json().catch(() => ({}));
  if (res.ok) return d as T;
  const e = res.status === 429 ? 'too many tries in a row. Wait a minute, then try again' : String(d.error ?? 'something went wrong. Try again in a minute');
  throw new WishlistError(`${e[0].toUpperCase()}${e.slice(1)}.`, res.status, d.taken);
}
export const getWishlist = (id: string) => request<PublicWishlist>(`/wishlist?id=${encodeURIComponent(id)}`);
export const wishlistAction = <T>(body: object) => request<T>('/wishlist', body);

/* Lists made in this browser, and gifts marked as taken from it. */
function read<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; }
}
function write(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } }

export const myLists = () => read<ListKey[]>('ui_lists', []);
export const rememberList = (l: ListKey) => write('ui_lists', [l, ...myLists().filter((x) => x.id !== l.id)]);
export const forgetList = (id: string) => write('ui_lists', myLists().filter((x) => x.id !== id));

const mark = (list: string, item: string) => `${list}/${item}`;
export const myMarks = () => read<Record<string, string>>('ui_taken', {});
export const isMine = (list: string, item: string) => !!myMarks()[mark(list, item)];
export function markToken(list: string, item: string): string {
  return myMarks()[mark(list, item)] ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}
export function setMark(list: string, item: string, token: string | null) {
  const all = myMarks();
  if (token) all[mark(list, item)] = token; else delete all[mark(list, item)];
  write('ui_taken', all);
}

export const showDate = (d: string) =>
  d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
export const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
