import React, { useCallback, useEffect, useState } from 'react';
import { INTEREST_API } from '@/lib/site';
import type { Wishlist } from '@/lib/wishlists';

interface Reported extends Wishlist { reason: string; reports: number }

/** Wishlists that visitors reported. */
export default function OwnerReports({ accessKey }: { accessKey: string }) {
  const [lists, setLists] = useState<Reported[] | null>(null);
  const [message, setMessage] = useState('');
  const call = useCallback(async (body?: object) => {
    const res = await fetch(`${INTEREST_API}/owner/wishlists`, {
      method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${accessKey}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!res.ok) throw new Error('Reported wishlists could not be loaded or changed. Try again in a minute.');
    return res.json();
  }, [accessKey]);
  const load = useCallback(() => call().then((d: { reports: Reported[] }) => setLists(d.reports)), [call]);
  useEffect(() => { load().catch((e) => setMessage(e.message)); }, [load]);
  const act = (action: string, id: string, done: string) => call({ action, id }).then(() => { setMessage(done); return load(); }).catch((e) => setMessage(e.message));
  return (
    <section className="mt-14"><h2 className="h-section">Reported wishlists</h2>
      {message && <p role="status" className="mt-3 font-semibold">{message}</p>}
      {lists?.length ? (
        <ul className="mt-4 border-t border-line">
          {lists.map((l) => (
            <li key={l.id} className="border-b border-line py-5 [overflow-wrap:anywhere]">
              <h3 className="text-xl">{l.title}</h3>
              <p>Reports: {l.reports}. Latest reason: {l.reason}</p>
              {l.note && <p className="text-ink-soft">{l.note}</p>}
              <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">{l.items.map((i) => <li key={i.id}>{[i.name, i.url, i.note].filter(Boolean).join(', ')}</li>)}</ul>
              <p className="mt-2 flex gap-x-5"><button type="button" onClick={() => act('remove', l.id, `${l.title} was deleted.`)} className="link py-2 font-semibold text-rani-deep">Delete list</button><button type="button" onClick={() => act('dismiss', l.id, 'Report dismissed.')} className="link py-2">It&apos;s fine</button></p>
            </li>
          ))}
        </ul>
      ) : lists && <p className="mt-3 text-ink-soft">None.</p>}
    </section>
  );
}
