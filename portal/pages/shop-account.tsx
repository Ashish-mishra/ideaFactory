import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Seo from '@/components/Seo';
import ShopGiftForm, { type ShopListing } from '@/components/ShopGiftForm';
import { rupeeText } from '@/lib/listings';
import { tagBySlug } from '@/lib/occasions';
import { INTEREST_API, SHOP_CLIENT_ID } from '@/lib/site';
import { choosePassword, finishReset, sendReset, shopApi, signedIn, SignedOut, signIn, signOut } from '@/lib/shopAuth';

interface Account {
  shop: { id: string; name: string; website: string; about: string; email: string; active: boolean };
  listings: ShopListing[];
  stats: { days: number; clicks: [string, number][]; buyers: [string, number][]; byDay: [string, number][] };
}
type Step = 'in' | 'first' | 'forgot' | 'reset';

function SignIn({ notice, onDone }: { notice: string; onDone: () => void }) {
  const [step, setStep] = useState<Step>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fresh, setFresh] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState<{ session: string; user: string } | null>(null);
  const [message, setMessage] = useState(notice);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const go = (s: Step, m = '') => { setStep(s); setMessage(m); setError(''); setPassword(''); setFresh(''); setCode(''); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (step === 'in') {
        const c = await signIn(email, password);
        if (c) { setChallenge(c); go('first', 'Welcome. Choose your own password to finish setting up.'); } else onDone();
      } else if (step === 'first') { await choosePassword(challenge!, fresh); onDone(); }
      else if (step === 'forgot') { await sendReset(email); go('reset', 'If that address has an account, a code is on its way. Check your spam folder too.'); }
      else { await finishReset(email, code, fresh); go('in', 'Password changed. Sign in with the new one.'); }
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }
  const title = { in: 'Shop sign-in', first: 'Choose a password', forgot: 'Reset your password', reset: 'Reset your password' }[step];
  const button = { in: 'Sign in', first: 'Save password', forgot: 'Email me a code', reset: 'Change password' }[step];
  return (
    <div className="max-w-md">
      <h1 className="h-page">{title}</h1>
      {message && <p role="status" className="mt-4 text-lg">{message}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        {step !== 'first' && <label className="block font-semibold">Email<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1 font-normal" /></label>}
        {step === 'in' && <label className="block font-semibold">Password<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field mt-1 font-normal" /></label>}
        {step === 'reset' && <label className="block font-semibold">Code from the email<input required inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className="field mt-1 font-normal" /></label>}
        {(step === 'first' || step === 'reset') && (
          <label className="block font-semibold">New password
            <input type="password" required minLength={10} autoComplete="new-password" aria-describedby="pw" value={fresh} onChange={(e) => setFresh(e.target.value)} className="field mt-1 font-normal" />
            <span id="pw" className="mt-1 block text-sm font-normal text-ink-soft">At least 10 characters, with a lowercase letter and a number.</span>
          </label>
        )}
        {error && <p role="alert" className="font-semibold text-rani-deep">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-rani">{busy ? 'One moment' : button}</button>
      </form>
      <p className="mt-6 flex flex-wrap gap-x-6">
        {step === 'in' ? <button type="button" onClick={() => go('forgot')} className="link py-2">Forgot password</button> : <button type="button" onClick={() => go('in')} className="link py-2">Back to sign-in</button>}
        {step === 'in' && <Link href="/partners/" className="link py-2">Apply to list your shop</Link>}
      </p>
    </div>
  );
}

const statusText = (l: ShopListing) =>
  l.status === 'approved' ? 'On the site' : l.status === 'rejected' ? (l.isLive ? 'Changes not approved. The earlier version is still on the site' : 'Needs changes') : l.isLive ? 'Changes waiting for approval. The earlier version is still on the site' : 'Waiting for approval';

function Dashboard({ data, days, setDays, reload, onSignedOut }: { data: Account; days: string; setDays: (d: string) => void; reload: () => Promise<void>; onSignedOut: (m: string) => void }) {
  const [editing, setEditing] = useState<ShopListing | 'new' | null>(null);
  const [removing, setRemoving] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { shop, listings, stats } = data;
  const total = stats.byDay.reduce((t, [, n]) => t + n, 0);
  const clicks = Object.fromEntries(stats.clicks);

  async function remove(id: string) {
    setError('');
    try { await shopApi('/shop/listing/delete', { id }); setRemoving(''); setMessage('Gift removed.'); await reload(); } catch (e) {
      if (e instanceof SignedOut) onSignedOut(e.message); else setError((e as Error).message);
    }
  }
  if (editing) {
    return <ShopGiftForm gift={editing === 'new' ? undefined : editing} website={shop.website} onCancel={() => setEditing(null)} onSignedOut={onSignedOut}
      onSaved={async (l) => { setEditing(null); setMessage(`${l.name} sent for approval.`); await reload(); }} />;
  }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="h-page">{shop.name}</h1>
        <button type="button" onClick={() => onSignedOut('You are signed out.')} className="link py-2">Sign out</button>
      </div>
      {!shop.active && <p className="mt-5 rounded-art bg-marigold-soft p-5 font-semibold">Your shop is paused, so shoppers can&apos;t see your gifts. <Link href="/help/" className="link">Contact us</Link> to ask about it.</p>}
      {message && <p role="status" className="mt-5 font-semibold text-leaf">{message}</p>}
      {error && <p role="alert" className="mt-5 font-semibold text-rani-deep">{error}</p>}

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="h-section">Your gifts</h2>
          <button type="button" onClick={() => { setMessage(''); setEditing('new'); }} className="btn btn-rani">Add a gift</button>
        </div>
        {listings.length === 0 ? <p className="mt-4 text-lg text-ink-soft">Nothing yet. Add your first gift, and we&apos;ll check it before shoppers see it.</p> : (
          <ul className="mt-5 border-t border-line">
            {listings.map((l) => (
              <li key={l.id} className="grid gap-x-8 gap-y-2 border-b border-line py-5 md:grid-cols-[1fr_auto]">
                <div>
                  <h3 className="text-xl [overflow-wrap:anywhere]">{l.name}</h3>
                  <p className="text-ink-soft">{rupeeText(l.price)}, delivered in about {l.days} {l.days === 1 ? 'day' : 'days'}</p>
                  <p className={`mt-1 font-semibold ${l.status === 'approved' ? 'text-leaf' : l.status === 'rejected' ? 'text-rani-deep' : ''}`}>{statusText(l)}</p>
                  {l.status === 'rejected' && l.note && <p className="mt-1 [overflow-wrap:anywhere]">What to change: {l.note}</p>}
                  {l.isLive && <p className="mt-1 text-sm text-ink-soft">Link presses in the last {stats.days} days: {clicks[l.id] ?? 0}</p>}
                </div>
                <div className="flex flex-wrap items-start gap-x-5">
                  {removing === l.id ? (
                    <><button type="button" autoFocus onClick={() => remove(l.id)} className="link py-2 font-semibold text-rani-deep">Remove for good</button><button type="button" onClick={() => setRemoving('')} className="link py-2">Keep it</button></>
                  ) : (
                    <><button type="button" onClick={() => { setMessage(''); setEditing(l); }} className="link py-2">Change<span className="sr-only"> {l.name}</span></button><button type="button" onClick={() => setRemoving(l.id)} className="link py-2">Remove<span className="sr-only"> {l.name}</span></button></>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="h-section">Your numbers</h2>
          <label className="text-sm font-semibold">Period
            <select value={days} onChange={(e) => setDays(e.target.value)} className="field mt-1 text-base font-normal"><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>
          </label>
        </div>
        <p className="mt-4 max-w-2xl text-lg">Shoppers pressed a link to your shop <strong>{total}</strong> {total === 1 ? 'time' : 'times'} in the last {stats.days} days. We can&apos;t see what they bought. Check your own site&apos;s orders for that.</p>
        {stats.buyers.length > 0 && (
          <div className="mt-8 max-w-2xl">
            <h3 className="text-2xl">Who they were buying for</h3>
            <table className="mt-3 w-full border-t border-line"><thead className="sr-only"><tr><th>Brief</th><th>Link presses</th></tr></thead>
              <tbody>{stats.buyers.map(([k, n]) => {
                const [p, o] = k.split('|');
                return <tr key={k} className="border-b border-line"><td className="py-2">{[tagBySlug(p)?.label ?? 'Anyone', tagBySlug(o)?.label ?? 'any occasion'].join(', ')}</td><td className="py-2 text-right font-semibold tabular-nums">{n}</td></tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-16 max-w-2xl">
        <h2 className="h-section">Your details</h2>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 [overflow-wrap:anywhere]">
          <dt className="font-semibold">Website</dt><dd>{shop.website}</dd>
          <dt className="font-semibold">Email</dt><dd>{shop.email}</dd>
          <dt className="font-semibold">Description</dt><dd>{shop.about}</dd>
        </dl>
        <p className="mt-4 text-ink-soft"><Link href="/help/" className="link">Contact us</Link> to change these or to close your account.</p>
      </section>
    </>
  );
}

export default function ShopAccountPage() {
  const [view, setView] = useState<'start' | 'out' | 'in'>('start');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState<Account | null>(null);
  const [days, setDays] = useState('30');
  const [error, setError] = useState('');

  const out = useCallback((m: string) => { signOut(); setData(null); setNotice(m); setView('out'); }, []);
  const load = useCallback(async () => {
    setError('');
    try { setData(await shopApi<Account>(`/shop/me?days=${days}`)); } catch (e) {
      if (e instanceof SignedOut) out(e.message); else setError((e as Error).message);
    }
  }, [days, out]);
  useEffect(() => { setView(signedIn() ? 'in' : 'out'); }, []);
  useEffect(() => { if (view === 'in') load(); }, [view, load]);

  const ready = INTEREST_API && SHOP_CLIENT_ID;
  return (
    <>
      <Seo title="Shop account | UniqueIdeas.in" description="Sign in to manage your shop's gifts." path="/shop-account/" noindex />
      <div className="wrap pt-10">
        {!ready && <><h1 className="h-page">Shop sign-in</h1><p className="mt-4 text-lg">Shop accounts aren&apos;t open yet. Please check back soon.</p></>}
        {ready && view === 'out' && <SignIn notice={notice} onDone={() => { setNotice(''); setView('in'); }} />}
        {ready && view === 'in' && !data && !error && <><h1 className="h-page">Shop account</h1><p role="status" className="mt-4 text-lg">Loading your shop</p></>}
        {ready && view === 'in' && error && <div>{!data && <h1 className="h-page">Shop account</h1>}<p role="alert" className="mt-4 font-semibold text-rani-deep">{error}</p><p className="mt-3 flex gap-6"><button type="button" onClick={load} className="link py-2">Try again</button><button type="button" onClick={() => out('You are signed out.')} className="link py-2">Sign out</button></p></div>}
        {ready && view === 'in' && data && <Dashboard data={data} days={days} setDays={setDays} reload={load} onSignedOut={out} />}
      </div>
    </>
  );
}
