import { useEffect, useState } from 'react';
import { INTEREST_API } from '@/lib/site';

/** Gift ids in order of shopper activity. Counts are never published. */
export interface Popular { days: number; all: string[]; groups: Record<string, string[]> }
const none: Popular = { days: 30, all: [], groups: {} };
let request: Promise<Popular> | undefined;

export function usePopular(): Popular {
  const [data, setData] = useState(none);
  useEffect(() => {
    if (!INTEREST_API) return;
    let on = true;
    request ??= fetch(`${INTEREST_API}/popular`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .catch(() => { request = undefined; return none; });
    request.then((d) => { if (on) setData(d); });
    return () => { on = false; };
  }, []);
  return data;
}

/** Ranked gifts first, in order. Everything else keeps its place after them. */
export function byPopularity<T>(list: T[], id: (x: T) => string, order: string[]): T[] {
  const place = (x: T) => { const i = order.indexOf(id(x)); return i < 0 ? order.length : i; };
  return [...list].sort((a, b) => place(a) - place(b));
}
