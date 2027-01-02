import React, { useState } from 'react';
import Link from 'next/link';
import TextPage from '@/components/TextPage';
import { postInterest } from '@/components/NotifyForm';
import { INTEREST_API } from '@/lib/site';

const empty = { shop: '', website: '', email: '', sells: '' };

function ApplyForm() {
  const [f, setF] = useState(empty);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  if (!INTEREST_API) return <p className="rounded-art bg-wash p-6">Applications aren&apos;t open yet. Please check back soon.</p>;
  if (state === 'done') return <p role="status" className="rounded-art bg-wash p-6 text-xl font-bold">Application sent. If it&apos;s a fit, we&apos;ll email you an invitation to your shop account.</p>;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const err = await postInterest('/partner', { ...f, consent });
    setError(err ?? '');
    setState(err ? 'idle' : 'done');
  }
  const field = (k: keyof typeof empty, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block text-sm font-semibold">{label}<input required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="field mt-1 text-base font-normal" {...props} /></label>
  );
  return (
    <form onSubmit={submit} className="space-y-4 rounded-art bg-wash p-6 sm:p-8">
      <h2 className="text-3xl">Apply to be listed</h2>
      {field('shop', 'Shop name', { maxLength: 80, autoComplete: 'organization' })}
      {field('website', 'Website', { maxLength: 200, placeholder: 'myshop.in', inputMode: 'url', autoComplete: 'url' })}
      {field('email', 'Your email', { type: 'email', maxLength: 120, autoComplete: 'email' })}
      <label className="block text-sm font-semibold">What you sell, and who it suits
        <textarea required minLength={20} maxLength={600} rows={4} value={f.sells} onChange={(e) => setF({ ...f, sells: e.target.value })} className="field mt-1 text-base font-normal" />
      </label>
      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 accent-rani" />
        <span>Store these details and email me about this application. <Link href="/privacy/" className="link">Privacy</Link></span>
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-rani-deep">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className="btn btn-rani w-full">{state === 'sending' ? 'Sending' : 'Send application'}</button>
    </form>
  );
}

export default function PartnersPage() {
  return (
    <TextPage title="List your shop" heading="Meet people who are already choosing a gift" path="/partners/" description="Sell gifts in India? Apply to be listed on UniqueIdeas.in and reach shoppers who have told us the person, occasion and budget.">
      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="prose-plain [&>h2:first-child]:mt-0">
          <h2>How it works</h2>
          <p>A shopper tells us who the gift is for, the occasion, the budget and what the person likes. When your gifts fit, we link straight to your site. The shopper buys from you. We don&apos;t handle the order or the payment.</p>
          <h2>What we look for</h2>
          <ul>
            <li>Gifts that suit a particular person or moment, not a general catalogue</li>
            <li>Clear prices, delivery times and returns on your own site</li>
            <li>Delivery within India</li>
            <li>Your own photos and your own designs, or the rights to use them</li>
          </ul>
          <h2>What you get</h2>
          <ul>
            <li>Links from the gift finder and the gift guides you suit</li>
            <li>An account where you add gifts and change them. We check each one before it appears</li>
            <li>Your own numbers: how many people we sent, for which gifts, and who they were buying for</li>
          </ul>
          <h2>What you can&apos;t buy</h2>
          <p>A higher position. Matches depend on the shopper&apos;s answers. If we are ever paid for a link, we say so next to it. Read <Link href="/shops/">how we choose</Link>.</p>
          <p>Already approved? <Link href="/shop-account/">Sign in to your shop account</Link>.</p>
        </div>
        <ApplyForm />
      </div>
    </TextPage>
  );
}
