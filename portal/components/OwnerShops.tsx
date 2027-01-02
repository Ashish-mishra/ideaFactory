import React, { useCallback, useEffect, useState } from 'react';
import { rupeeText, type Listing } from '@/lib/listings';
import { tagBySlug } from '@/lib/occasions';
import { INTEREST_API } from '@/lib/site';

interface Application { id: string; shop: string; website: string; email: string; sells: string; createdAt: string }
interface Shop { id: string; name: string; website: string; about: string; email: string; active: boolean }
type Fields = Omit<Listing, 'id' | 'shop'>;
interface OwnerListing { id: string; item: string; shop: string; draft: Fields; live?: Fields; status: string; rev: string }
export interface ShopData { applications: Application[]; shops: Shop[]; listings: OwnerListing[] }

const labels = (s: string[]) => s.map((x) => tagBySlug(x)?.label ?? x).join(', ');

function ApplicationRow({ a, act }: { a: Application; act: (b: object, done: string) => Promise<boolean> }) {
  const [name, setName] = useState(a.shop);
  const [about, setAbout] = useState('');
  const [sure, setSure] = useState(false);
  return (
    <li className="border-b border-line py-6">
      <h3 className="text-xl">{a.shop}</h3>
      <p><a href={a.website} target="_blank" rel="noopener noreferrer nofollow" className="link [overflow-wrap:anywhere]">{a.website}</a>, {a.email}, applied {a.createdAt.slice(0, 10)}</p>
      <p className="mt-1 text-ink-soft [overflow-wrap:anywhere]">{a.sells}</p>
      <form onSubmit={(e) => { e.preventDefault(); act({ action: 'approve-shop', id: a.id, name, about }, `${name} approved. We emailed an invitation to ${a.email}.`); }} className="mt-4 grid max-w-3xl items-end gap-3 sm:grid-cols-[1fr_2fr]">
        <label className="text-sm font-semibold">Public name<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="field mt-1 text-base font-normal" /></label>
        <label className="text-sm font-semibold">Public description<input required minLength={10} maxLength={200} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="One line about what the shop makes" className="field mt-1 text-base font-normal" /></label>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-2">
          <button type="submit" className="btn btn-ink">Approve and invite</button>
          {sure ? <button type="button" onClick={() => act({ action: 'decline-shop', id: a.id }, `${a.shop} declined and deleted.`)} className="link py-2 font-semibold text-rani-deep">Delete this application</button>
            : <button type="button" onClick={() => setSure(true)} className="link py-2">Decline</button>}
        </p>
      </form>
    </li>
  );
}

function GiftRow({ l, shop, act }: { l: OwnerListing; shop: string; act: (b: object, done: string) => Promise<boolean> }) {
  const [note, setNote] = useState<string | null>(null);
  const d = l.draft;
  return (
    <li className="border-b border-line py-6">
      <h3 className="text-xl [overflow-wrap:anywhere]">{d.name}</h3>
      <p>{shop}, {rupeeText(d.price)}, {d.days} days. {l.live ? 'This is a change to a gift already on the site.' : 'New gift.'}</p>
      <p className="mt-1 [overflow-wrap:anywhere]">{d.why}</p>
      <p className="mt-1 text-sm text-ink-soft">Suits: {labels(d.people)}. Occasions: {labels(d.occasions) || 'any'}. Interests: {d.likes.join(', ') || 'none'}.</p>
      <p className="mt-1"><a href={d.url} target="_blank" rel="noopener noreferrer nofollow" className="link [overflow-wrap:anywhere]">{d.url}</a></p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => act({ action: 'approve-listing', id: l.id, rev: l.rev }, `${d.name} is on the site. It can take 5 minutes to appear.`)} className="btn btn-ink">Approve<span className="sr-only"> {d.name}</span></button>
        {note === null ? <button type="button" onClick={() => setNote('')} className="link py-2">Ask for changes</button> : (
          <form onSubmit={(e) => { e.preventDefault(); act({ action: 'reject-listing', id: l.id, rev: l.rev, note }, `Sent back to ${shop}.`); }} className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-semibold">What should they change?<input autoFocus required minLength={5} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="field mt-1 text-base font-normal" /></label>
            <button type="submit" className="btn btn-line">Send back</button>
          </form>
        )}
      </div>
    </li>
  );
}

function ShopRow({ s, count, act }: { s: Shop; count: number; act: (b: object, done: string) => Promise<boolean> }) {
  const [sure, setSure] = useState(false);
  return (
    <li className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[1fr_auto]">
      <div><h3 className="text-xl">{s.name}{!s.active && <span className="text-base font-normal"> (paused)</span>}</h3>
        <p className="text-ink-soft [overflow-wrap:anywhere]">{s.website}, {s.email}. Gifts on the site: {count}</p></div>
      <div className="flex flex-wrap items-start gap-x-5">
        {sure ? (
          <><button type="button" onClick={() => act({ action: 'remove-shop', id: s.id }, `${s.name} and its gifts were removed.`)} className="link py-2 font-semibold text-rani-deep">Delete shop, gifts and sign-in</button><button type="button" onClick={() => setSure(false)} className="link py-2">Keep</button></>
        ) : (
          <>
            <button type="button" onClick={() => act({ action: s.active ? 'pause-shop' : 'resume-shop', id: s.id }, s.active ? `${s.name} is paused.` : `${s.name} is back on the site.`)} className="link py-2">{s.active ? 'Pause' : 'Resume'}<span className="sr-only"> {s.name}</span></button>
            <button type="button" onClick={() => act({ action: 'resend-invite', id: s.id }, `New invitation sent to ${s.email}.`)} className="link py-2">Resend invitation<span className="sr-only"> to {s.name}</span></button>
            <button type="button" onClick={() => setSure(true)} className="link py-2">Remove<span className="sr-only"> {s.name}</span></button>
          </>
        )}
      </div>
    </li>
  );
}

/** Applications, gifts to approve and listed shops. Uses the same access key as the rest of the report. */
export default function OwnerShops({ accessKey, onData }: { accessKey: string; onData: (d: ShopData) => void }) {
  const [data, setData] = useState<ShopData | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const call = useCallback(async (body?: object) => {
    const res = await fetch(`${INTEREST_API}/owner/shops`, {
      method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${accessKey}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Not done: ${d.error ?? 'something went wrong'}.`);
    return d;
  }, [accessKey]);
  const load = useCallback(async () => { const d = (await call()) as ShopData; setData(d); onData(d); }, [call, onData]);
  const fail = (e: unknown) => setError(e instanceof TypeError ? 'Could not connect. Check your connection.' : (e as Error).message);
  useEffect(() => { load().catch(fail); }, [load]);

  async function act(body: object, done: string) {
    setMessage('');
    setError('');
    let ok = true;
    try { await call(body); setMessage(done); } catch (e) { fail(e); ok = false; }
    await load().catch(fail); // show the current state even after a refusal
    return ok;
  }
  if (!data) return <section className="mt-14"><h2 className="h-section">Shops</h2><p role="status" className="mt-3">{error || 'Loading shops'}</p></section>;
  const waiting = data.listings.filter((l) => l.status === 'pending');
  const name = (id: string) => data.shops.find((s) => s.id === id)?.name ?? id;
  return (
    <>
      <div className="sticky top-20 z-20 mt-10 empty:hidden" aria-live="polite">{(message || error) && <p role={error ? 'alert' : 'status'} className={`rounded-xl p-4 font-semibold text-white ${error ? 'bg-rani-deep' : 'bg-ink'}`}>{error || message}</p>}</div>
      <section className="mt-10"><h2 className="h-section">Gifts to approve</h2>
        {waiting.length ? <ul className="mt-4 border-t border-line">{waiting.map((l) => <GiftRow key={l.id + l.rev} l={l} shop={name(l.shop)} act={act} />)}</ul> : <p className="mt-3 text-ink-soft">Nothing is waiting.</p>}
      </section>
      <section className="mt-14"><h2 className="h-section">Shop applications</h2>
        {data.applications.length ? <ul className="mt-4 border-t border-line">{data.applications.map((a) => <ApplicationRow key={a.id} a={a} act={act} />)}</ul> : <p className="mt-3 text-ink-soft">None waiting. They arrive from the List your shop page.</p>}
      </section>
      <section className="mt-14"><h2 className="h-section">Listed shops</h2>
        {data.shops.length ? <ul className="mt-4 border-t border-line">{data.shops.map((s) => <ShopRow key={s.id} s={s} count={s.active ? data.listings.filter((l) => l.shop === s.id && l.live).length : 0} act={act} />)}</ul> : <p className="mt-3 text-ink-soft">None yet.</p>}
      </section>
    </>
  );
}
