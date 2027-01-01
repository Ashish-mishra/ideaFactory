import React, { useState } from 'react';
import Link from 'next/link';
import { INTEREST_API } from '@/lib/site';
import { voteKey } from '@/lib/catalogue';

export async function postInterest(path: string, body: object): Promise<string | null> {
  try {
    const res = await fetch(`${INTEREST_API}${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (res.ok) return null;
    const d = await res.json().catch(() => ({}));
    if (res.status === 429) return 'Too many tries in a row. Wait a minute, then send it again.';
    return d.error ? `Not sent: ${d.error}.` : 'Not sent. Please try again in a minute.';
  } catch {
    return 'Not sent. Check your connection and try again.';
  }
}

/** WhatsApp sign-up for one concept. Renders nothing until the interest API is configured. */
export default function NotifyForm({ slug, name }: { slug: string; name: string }) {
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  if (!INTEREST_API) return null;
  if (state === 'done') return <p role="status" className="rounded-xl bg-wash p-5 font-semibold">Done. We&apos;ll message you on WhatsApp when this is ready.</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError('');
    const err = await postInterest('/interest', { slug: voteKey(slug), name, phone, consent });
    setError(err ?? '');
    setState(err ? 'idle' : 'done');
  }

  return (
    <form onSubmit={submit} className="rounded-xl bg-wash p-5">
      <label htmlFor={`wa-${slug}`} className="font-semibold">Get a WhatsApp message when it&apos;s ready</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input id={`wa-${slug}`} type="tel" inputMode="tel" autoComplete="tel" required placeholder="10-digit mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" />
        <button type="submit" disabled={state === 'sending'} className="btn btn-ink shrink-0">{state === 'sending' ? 'Sending' : 'Notify me'}</button>
      </div>
      <label className="mt-3 flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 accent-rani" />
        <span>I agree to be contacted on WhatsApp about this gift. My number is used only for that, and I can reply STOP any time. <Link href="/privacy/" className="link">Privacy</Link></span>
      </label>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-rani-deep">{error}</p>}
    </form>
  );
}
