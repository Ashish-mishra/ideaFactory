import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GiftGrid } from '@/components/GiftCard';
import { gifts, searchGifts, voteKey } from '@/lib/catalogue';
import { events, people, styles } from '@/lib/occasions';
import { brandConfig } from '@/data/products';
import { useUrlState } from '@/lib/useUrlState';
import { trackSearch } from '@/lib/intent';
import { useStore } from '@/lib/store';

const empty = { q: '', for: '', occasion: '', show: '', brand: '', sort: '' };
type Filters = typeof empty;

const parseFilters = (q: Record<string, string | string[] | undefined>): Filters =>
  Object.fromEntries(Object.keys(empty).map((k) => [k, typeof q[k] === 'string' ? q[k] : ''])) as unknown as Filters;
const filterQuery = (f: Filters) => Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as Record<string, string>;

/** Filterable list. Filters live in the URL so a filtered view can be shared or bookmarked. */
export default function Catalogue({ only }: { only?: 'idea' }) {
  const { counts } = useStore();
  const [f, setF] = useUrlState<Filters>(empty, parseFilters, filterQuery);

  const update = (patch: Partial<Filters>) => setF({ ...f, ...patch });

  const votes = (slug: string) => counts[voteKey(slug)] ?? 0;
  const show = only ?? f.show;
  let list = searchGifts(f.q).filter((g) =>
    (!show || g.kind === show) && (!f.for || g.occasions.includes(f.for)) &&
    (!f.occasion || g.occasions.includes(f.occasion)) && (!f.brand || g.brand === f.brand));
  const found = searchGifts(f.q).length;
  useEffect(() => {
    const t = setTimeout(() => trackSearch(f.q, found), 2000);
    return () => clearTimeout(t);
  }, [f.q, found]);
  const sort = f.sort || (only ? 'votes' : '');
  if (sort === 'votes') list = [...list].sort((a, b) => votes(b.slug) - votes(a.slug));
  if (sort === 'name') list = [...list].sort((a, b) => a.name.replace(/^The /, '').localeCompare(b.name.replace(/^The /, '')));
  const active = Object.entries(f).some(([k, v]) => v && k !== 'sort');

  const select = (k: keyof Filters, label: string, options: [string, string][]) => (
    <label className="block text-sm font-semibold">
      {label}
      <select value={f[k]} onChange={(e) => update({ [k]: e.target.value })} className="field mt-1 text-base font-normal">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );

  return (
    <div>
      <div role="search" className="grid grid-cols-2 gap-3 rounded-art bg-wash p-4 sm:grid-cols-3 sm:p-5 lg:grid-cols-[1.6fr_repeat(5,1fr)] lg:data-[only=idea]:grid-cols-[1.6fr_repeat(4,1fr)]" data-only={only}>
        <label className="col-span-2 block text-sm font-semibold sm:col-span-3 lg:col-span-1">
          Search
          <input type="search" value={f.q} onChange={(e) => update({ q: e.target.value })} placeholder="Try voice, lamp or clock" className="field mt-1 text-base font-normal" />
        </label>
        {select('for', 'For', [['', 'Anyone'], ...people.map((p): [string, string] => [p.slug, p.label])])}
        {select('occasion', 'Occasion', [['', 'Any'], ...[...events, ...styles].map((p): [string, string] => [p.slug, p.label])])}
        {!only && select('show', 'Show', [['', 'Everything'], ['product', 'Order now'], ['idea', 'Open for votes']])}
        {select('brand', 'Shop', [['', 'Both'], ...Object.entries(brandConfig).map(([k, b]): [string, string] => [k, b.label])])}
        {select('sort', 'Sort', only ? [['', 'Most wanted'], ['name', 'A to Z']] : [['', 'Order now first'], ['votes', 'Most wanted'], ['name', 'A to Z']])}
      </div>
      <div className="my-6 flex flex-wrap items-center gap-x-5">
        <p role="status" className="font-semibold">{list.length} {list.length === 1 ? 'gift' : 'gifts'}</p>
        {active && <button type="button" onClick={() => update(empty)} className="link py-2">Clear filters</button>}
      </div>
      {list.length ? <GiftGrid gifts={list} heading="h2" /> : (
        <div className="rounded-art bg-wash p-8 sm:p-10">
          <p className="text-xl font-bold">No gifts match those filters</p>
          <p className="mt-1 text-ink-soft">Remove a filter, or <Link href="/find/" className="link">describe the person instead</Link> and we&apos;ll search other shops too.</p>
          <button type="button" onClick={() => update(empty)} className="btn btn-ink mt-5">Show all {only ? gifts.filter((g) => g.kind === only).length : gifts.length}</button>
        </div>
      )}
    </div>
  );
}
