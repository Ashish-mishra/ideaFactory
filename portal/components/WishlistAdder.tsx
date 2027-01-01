import React, { useState } from 'react';
import { allRefs, resolveRef, type GiftRef } from '@/lib/giftRefs';
import type { Listings } from '@/lib/listings';
import { useStore } from '@/lib/store';
import type { WishItem } from '@/lib/wishlists';

/** Adds a gift from this site, or a link from anywhere. */
export default function WishlistAdder({ items, partners, busy, onAdd }: { items: WishItem[]; partners: Listings; busy: boolean; onAdd: (i: WishItem) => Promise<boolean> }) {
  const { saved } = useStore();
  const [q, setQ] = useState('');
  const [own, setOwn] = useState({ name: '', url: '', price: '', note: '' });
  const have = new Set(items.map((i) => i.ref));
  const term = q.trim().toLowerCase();
  const pool = term ? allRefs(partners).filter((g) => `${g.name} ${g.detail}`.toLowerCase().includes(term)) : saved.map((r) => resolveRef(r, partners)).filter((g): g is GiftRef => !!g);
  const options = pool.filter((g) => !have.has(g.ref)).slice(0, 8);

  async function addOwn(e: React.FormEvent) {
    e.preventDefault();
    const { name, url, price, note } = own;
    if (await onAdd({ name, ...(url ? { url } : {}), ...(price ? { price: Number(price) } : {}), ...(note ? { note } : {}) })) setOwn({ name: '', url: '', price: '', note: '' });
  }
  const field = (k: keyof typeof own, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block text-sm font-semibold">{label}<input value={own[k]} onChange={(e) => setOwn({ ...own, [k]: e.target.value })} className="field mt-1 text-base font-normal" {...props} /></label>
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="rounded-art bg-wash p-6">
        <h3 className="text-2xl">Add from this site</h3>
        <label className="mt-3 block text-sm font-semibold">Search gifts<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try lamp, coffee or plant" className="field mt-1 text-base font-normal" /></label>
        {options.length > 0 && !term && <p className="mt-4 font-semibold">Your saved gifts</p>}
        <ul className="mt-2">
          {options.map((g) => (
            <li key={g.ref} className="flex items-start justify-between gap-4 border-b border-line py-3">
              <span><span className="font-semibold">{g.name}</span><span className="block text-sm text-ink-soft">{g.detail}</span></span>
              <button type="button" disabled={busy} onClick={() => onAdd({ ref: g.ref, name: g.name })} className="link shrink-0 py-1 font-semibold">Add<span className="sr-only"> {g.name}</span></button>
            </li>
          ))}
        </ul>
        {term && !options.length && <p className="mt-3 text-ink-soft">Nothing else matches. Add it from another shop instead.</p>}
      </div>
      <form onSubmit={addOwn} className="space-y-4 rounded-art bg-wash p-6">
        <h3 className="text-2xl">Add from anywhere</h3>
        {field('name', 'What is it?', { required: true, minLength: 2, maxLength: 120 })}
        {field('url', 'Link (optional)', { maxLength: 1000, inputMode: 'url', placeholder: 'https://' })}
        <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
          {field('price', 'About how much, in ₹', { type: 'number', min: 1, max: 10000000, inputMode: 'numeric' })}
          {field('note', 'Size, colour or other note', { maxLength: 200 })}
        </div>
        <button type="submit" disabled={busy} className="btn btn-ink">Add to wishlist</button>
      </form>
    </div>
  );
}
