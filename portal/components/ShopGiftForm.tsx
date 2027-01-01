import React, { useState } from 'react';
import { events, people } from '@/lib/occasions';
import { interests } from '@/lib/intent';
import type { Listing } from '@/lib/listings';
import { shopApi, SignedOut } from '@/lib/shopAuth';

export interface ShopListing extends Omit<Listing, 'shop'> { isLive: boolean; status: 'pending' | 'approved' | 'rejected'; note?: string; updatedAt: string }

function Choices({ legend, hint, options, value, onChange }: { legend: string; hint?: string; options: [string, string][]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      {hint && <p className="text-sm text-ink-soft">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {options.map(([id, label]) => (
          <label key={id} className="flex items-center gap-2 py-1">
            <input type="checkbox" className="size-4 accent-rani" checked={value.includes(id)} onChange={(e) => onChange(e.target.checked ? [...value, id] : value.filter((x) => x !== id))} />{label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function ShopGiftForm({ gift, website, onSaved, onCancel, onSignedOut }: { gift?: ShopListing; website: string; onSaved: (l: ShopListing) => void; onCancel: () => void; onSignedOut: (m: string) => void }) {
  const [f, setF] = useState({
    name: gift?.name ?? '', why: gift?.why ?? '', url: gift?.url ?? '', price: gift ? String(gift.price) : '', days: gift ? String(gift.days) : '',
    people: gift?.people ?? [], occasions: gift?.occasions ?? [], likes: gift?.likes ?? [],
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await shopApi<{ listing: ShopListing }>('/shop/listing', { ...f, price: Number(f.price), days: Number(f.days), ...(gift ? { id: gift.id } : {}) });
      onSaved(r.listing);
    } catch (err) {
      if (err instanceof SignedOut) return onSignedOut(err.message);
      setError((err as Error).message);
      setBusy(false);
    }
  }
  const input = (k: 'name' | 'url' | 'price' | 'days', label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block text-sm font-semibold">{label}<input required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="field mt-1 text-base font-normal" {...props} /></label>
  );
  return (
    <form onSubmit={submit} className="max-w-3xl space-y-5 rounded-art bg-wash p-6 sm:p-8">
      <h1 className="text-3xl">{gift ? 'Change this gift' : 'Add a gift'}</h1>
      {gift?.isLive && <p className="text-ink-soft">Shoppers keep seeing the approved version until we approve your changes.</p>}
      {input('name', 'Name', { maxLength: 80, autoFocus: true })}
      <label className="block text-sm font-semibold">Why it makes a good gift
        <textarea required minLength={20} maxLength={220} rows={3} value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} className="field mt-1 text-base font-normal" />
      </label>
      {input('url', `Link to the gift on ${new URL(website).hostname}`, { type: 'url', maxLength: 500, placeholder: `${website}/gift-page` })}
      <div className="grid gap-5 sm:grid-cols-2">
        {input('price', 'Price in rupees', { type: 'number', min: 1, max: 1000000, step: 1, inputMode: 'numeric' })}
        {input('days', 'Usual delivery time in days', { type: 'number', min: 1, max: 90, step: 1, inputMode: 'numeric' })}
      </div>
      <Choices legend="Who does it suit?" options={people.map((p): [string, string] => [p.slug, p.label])} value={f.people} onChange={(v) => setF({ ...f, people: v })} />
      <Choices legend="Occasions" hint="Leave empty if it suits any occasion." options={events.map((p): [string, string] => [p.slug, p.label])} value={f.occasions} onChange={(v) => setF({ ...f, occasions: v })} />
      <Choices legend="Interests it matches" options={interests} value={f.likes} onChange={(v) => setF({ ...f, likes: v })} />
      {error && <p role="alert" className="font-semibold text-rani-deep">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn btn-rani">{busy ? 'Sending' : 'Send for approval'}</button>
        <button type="button" onClick={onCancel} className="btn btn-line">Cancel</button>
      </div>
    </form>
  );
}
