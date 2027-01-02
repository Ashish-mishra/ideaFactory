import React from 'react';
import Link from 'next/link';
import GiftPicture from '@/components/GiftPicture';
import SaveButton from '@/components/SaveButton';
import { voteKey, type GiftItem } from '@/lib/catalogue';
import { useStore } from '@/lib/store';

export default function GiftCard({ gift, heading: H = 'h3' }: { gift: GiftItem; heading?: 'h2' | 'h3' }) {
  const { counts } = useStore();
  const votes = counts[voteKey(gift.slug)] ?? 0;
  return (
    <article className="group relative flex flex-col">
      <div className="aspect-[13/10] overflow-hidden rounded-art">
        <GiftPicture gift={gift} />
      </div>
      <div className="absolute right-2.5 top-2.5 z-10"><SaveButton id={gift.id} name={gift.name} /></div>
      <H className="mt-4 text-xl leading-tight">
        {/* the link covers the whole card; the save button sits above it */}
        <Link href={gift.href} className="after:absolute after:inset-0 group-hover:text-rani">{gift.name}</Link>
      </H>
      <p className="mt-1 text-ink-soft">{gift.tagline}</p>
      <p className="mt-2 font-semibold">
        {gift.kind === 'product' ? (
          <>{gift.price} <span className="font-normal text-leaf">{gift.badge === 'Pre-Order' ? 'Pre-order open' : 'Ready to order'}</span></>
        ) : (
          <span className="font-normal text-ink-soft">
            Concept{votes > 0 ? `, ${votes} ${votes === 1 ? 'vote' : 'votes'}` : ', open for votes'}
          </span>
        )}
      </p>
    </article>
  );
}

export function GiftGrid({ gifts, heading }: { gifts: GiftItem[]; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {gifts.map((g) => <li key={g.id}><GiftCard gift={g} heading={heading} /></li>)}
    </ul>
  );
}
