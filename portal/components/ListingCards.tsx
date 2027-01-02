import React from 'react';
import SaveButton from '@/components/SaveButton';
import { listingRef } from '@/lib/giftRefs';
import ShopLink from '@/components/ShopLink';
import { rupeeText, type ListedShop, type Listing } from '@/lib/listings';
import type { Routed } from '@/lib/intent';

/** Gifts added by listed shops. */
export default function ListingCards({ items, shops, heading: H = 'h3' }: { items: Routed<Listing>[]; shops: ListedShop[]; heading?: 'h3' | 'h4' }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ item: g, reason }) => {
        const shop = shops.find((s) => s.id === g.shop);
        return (
          <li key={`${g.shop}-${g.id}`} className="flex flex-col rounded-art bg-wash p-6">
            <div className="flex items-start justify-between gap-3"><p className="text-sm text-ink-soft">{shop?.name}</p><div className="-mr-2 -mt-3"><SaveButton id={listingRef(g)} name={g.name} /></div></div>
            <H className="mt-1 text-xl leading-tight [overflow-wrap:anywhere]">{g.name}</H>
            <p className="mt-2 text-ink-soft [overflow-wrap:anywhere]">{g.why}</p>
            {reason && <p className="mt-2 text-sm font-semibold text-leaf">{reason}</p>}
            <p className="mt-auto pt-4"><strong>{rupeeText(g.price)}</strong>, delivered in about {g.days} {g.days === 1 ? 'day' : 'days'}</p>
            <p className="mt-3">
              <ShopLink shop={g.shop} item={g.id} href={g.url} className="btn btn-line">See it at {shop?.name}<span className="sr-only">: {g.name} (opens in a new tab)</span></ShopLink>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
