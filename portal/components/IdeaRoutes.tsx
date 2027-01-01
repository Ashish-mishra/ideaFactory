import React from 'react';
import Link from 'next/link';
import SaveButton from '@/components/SaveButton';
import ShopLink from '@/components/ShopLink';
import { merchantById, merchants } from '@/data/merchants';
import { ideaUrl, type Routed } from '@/lib/intent';
import type { GiftIdea } from '@/data/giftIdeas';

/** Gift types sold elsewhere, each with links to shops that carry them. */
export function IdeaRoutes({ ideas, budget = '', heading: H = 'h3' }: { ideas: Routed<GiftIdea>[]; budget?: string; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="grid gap-x-12 border-t border-line md:grid-cols-2">
      {ideas.map(({ item, reason }) => (
        <li key={item.id} className="flex flex-col border-b border-line py-6">
          <div className="flex items-start justify-between gap-3"><H className="text-xl">{item.name}</H><div className="-mt-2"><SaveButton id={`g:${item.id}`} name={item.name} /></div></div>
          <p className="mt-1.5 text-ink-soft">{item.why}</p>
          {reason && <p className="mt-1.5 text-sm font-semibold text-leaf">{reason}</p>}
          <p className="mt-auto flex flex-wrap gap-x-5 pt-2">
            {item.shops.map((s) => (
              <ShopLink key={s} shop={s} item={item.id} href={ideaUrl(item, s, budget)} className="link py-1.5 font-semibold">
                {merchantById(s)!.action}<span className="sr-only"> for {item.name.toLowerCase()} (opens in a new tab)</span>
              </ShopLink>
            ))}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function Disclosure() {
  const paid = merchants.filter((m) => m.paid).map((m) => m.name);
  return (
    <p className="max-w-2xl text-sm text-ink-soft">
      {paid.length
        ? <>We may earn a commission when you buy through {paid.join(' or ')}. It doesn&apos;t change what we suggest or the price you pay. {paid.includes('Amazon.in') && 'As an Amazon Associate we earn from qualifying purchases. '}</>
        : 'We are not paid for these links. '}
      We run CreateMyGift and BoxTales. <Link href="/shops/" className="link">How we choose</Link>
    </p>
  );
}
