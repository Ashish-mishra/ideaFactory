import React from 'react';
import { events } from '@/lib/occasions';

export interface DetailValues { title: string; occasion: string; date: string; note: string }

/** Name, occasion, date and note. Used when making and when editing a wishlist. */
export default function WishlistDetails({ value, onChange }: { value: DetailValues; onChange: (v: DetailValues) => void }) {
  const set = (k: keyof DetailValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <>
      <label className="block text-sm font-semibold">Name of the wishlist
        <input required minLength={3} maxLength={80} placeholder="Priya's birthday" value={value.title} onChange={set('title')} className="field mt-1 text-base font-normal" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Occasion
          <select value={value.occasion} onChange={set('occasion')} className="field mt-1 text-base font-normal">
            <option value="">Something else</option>
            {events.map((e) => <option key={e.slug} value={e.slug}>{e.label}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold">Date (optional)
          <input type="date" value={value.date} onChange={set('date')} className="field mt-1 text-base font-normal" />
        </label>
      </div>
      <label className="block text-sm font-semibold">Note to friends (optional)
        <textarea maxLength={400} rows={3} value={value.note} onChange={set('note')} className="field mt-1 text-base font-normal" />
      </label>
      <p className="text-sm text-ink-soft">Anyone with the link can read this, so leave out addresses, phone numbers and birth years.</p>
    </>
  );
}
