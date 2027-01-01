import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { VOTES_API } from '@/lib/site';
import { voteKey } from '@/lib/catalogue';

/** Saved gifts, votes and recently viewed items. Everything personal stays in this browser's localStorage. */
interface Store {
  ready: boolean;
  saved: string[];
  toggleSaved: (id: string) => void;
  recent: string[];
  markViewed: (id: string) => void;
  counts: Record<string, number>;
  voted: Record<string, boolean>;
  vote: (slug: string) => Promise<'voted' | 'removed' | 'error'>;
  toast: string;
  say: (message: string) => void;
}

const Ctx = createContext<Store | null>(null);

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T; } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

function fingerprint(): string {
  const make = () => (crypto.randomUUID?.() ?? `${Math.random()}${Date.now()}`).replace(/[^a-z0-9]/gi, '');
  try {
    let id = localStorage.getItem('ui_fp');
    if (!id) { id = make(); localStorage.setItem('ui_fp', id); }
    return id;
  } catch { return make(); }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [voted, setVoted] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = useRef(new Set<string>());

  useEffect(() => {
    setSaved(strings(read('ui_saved', [])));
    // merge: a page may have called markViewed before this effect ran (child effects run first)
    setRecent((r) => [...r, ...strings(read('ui_recent', [])).filter((x) => !r.includes(x))].slice(0, 8));
    const v: Record<string, boolean> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) ?? '';
        if (k.startsWith('ui_voted_') && localStorage.getItem(k) === '1') v[k.slice('ui_voted_'.length)] = true;
      }
    } catch { /* private mode */ }
    setVoted(v);
    setReady(true);

    fetch(`${VOTES_API}/counts`)
      .then((r) => r.json())
      .then((d: { counts?: { slug: string; up: number }[] }) =>
        setCounts(Object.fromEntries((d.counts ?? []).map((c) => [c.slug, Number(c.up) || 0]))))
      .catch(() => { /* counts are optional */ });

    // keep several open tabs in step
    const sync = (e: StorageEvent) => { if (e.key === 'ui_saved') setSaved(strings(read('ui_saved', []))); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => { if (ready) write('ui_recent', recent); }, [ready, recent]);

  const say = useCallback((message: string) => {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(''), 3200);
  }, []);

  const toggleSaved = useCallback((id: string) => {
    const current = strings(read('ui_saved', []));
    const has = current.includes(id);
    const next = has ? current.filter((x) => x !== id) : [id, ...current];
    write('ui_saved', next);
    setSaved(next);
    say(has ? 'Removed from saved gifts' : 'Saved');
  }, [say]);

  const markViewed = useCallback((id: string) => {
    setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 8));
  }, []);

  const vote = useCallback(async (slug: string) => {
    const key = voteKey(slug);
    if (busy.current.has(key)) return 'error' as const;
    busy.current.add(key);
    const direction = voted[key] ? 0 : 1;
    try {
      const res = await fetch(`${VOTES_API}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: key, direction, fingerprint: fingerprint() }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const d = await res.json();
      setVoted((v) => ({ ...v, [key]: direction === 1 }));
      try { localStorage.setItem(`ui_voted_${key}`, String(direction)); } catch { /* private mode */ }
      if (typeof d.up === 'number') setCounts((c) => ({ ...c, [key]: d.up }));
      say(direction ? 'Vote counted' : 'Vote removed');
      return direction ? 'voted' as const : 'removed' as const;
    } catch {
      say("Your vote didn't go through. Check your connection and try again.");
      return 'error' as const;
    } finally {
      busy.current.delete(key);
    }
  }, [voted, say]);

  const value = useMemo(
    () => ({ ready, saved, toggleSaved, recent, markViewed, counts, voted, vote, toast, say }),
    [ready, saved, toggleSaved, recent, markViewed, counts, voted, vote, toast, say]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
