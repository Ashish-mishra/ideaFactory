import { useEffect, useState } from 'react';
import { INTEREST_API } from '@/lib/site';
import { reason, type Brief, type Routed } from '@/lib/intent';

/** A gift added by a listed shop and approved by us. Loaded in the browser, so approvals show without a rebuild. */
export interface Listing { id: string; shop: string; name: string; why: string; url: string; price: number; days: number; people: string[]; occasions: string[]; likes: string[] }
export interface ListedShop { id: string; name: string; website: string; about: string }
export interface Listings { shops: ListedShop[]; listings: Listing[] }

const none: Listings = { shops: [], listings: [] };
let request: Promise<Listings> | undefined;

export function useListings(): Listings {
  const [data, setData] = useState(none);
  useEffect(() => {
    if (!INTEREST_API) return;
    let on = true;
    request ??= fetch(`${INTEREST_API}/listings`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .catch(() => { request = undefined; return none; }); // the rest of the page works without them
    request.then((d) => { if (on) setData(d); });
    return () => { on = false; };
  }, []);
  return data;
}

/** Same rules as our own suggestions: person, occasion, budget and time are firm; interests decide the order. */
export function matchListings(b: Brief, all: Listing[]): Routed<Listing>[] {
  const shared = (l: Listing) => b.likes.filter((x) => l.likes.includes(x)).length;
  return all
    .filter((l) => (!b.for || l.people.includes(b.for))
      && (!b.occasion || !l.occasions.length || l.occasions.includes(b.occasion))
      && (!b.budget || l.price <= Number(b.budget)) && (!b.when || l.days <= 7))
    .sort((x, y) => shared(y) - shared(x))
    .map((item) => ({ item, reason: reason(b, item.likes) }));
}

export const rupeeText = (n: number) => `₹${n.toLocaleString('en-IN')}`;
