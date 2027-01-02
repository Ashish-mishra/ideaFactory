import React, { useMemo } from 'react';
import Link from 'next/link';
import TextPage from '@/components/TextPage';
import SaveButton from '@/components/SaveButton';
import ShopLink from '@/components/ShopLink';
import { Disclosure } from '@/components/IdeaRoutes';
import { giftIdeas } from '@/data/giftIdeas';
import { products } from '@/data/products';
import { allRefs, listingRef, resolveRef, type GiftRef } from '@/lib/giftRefs';
import { briefQuery, emptyBrief, interestLabel, interests, matchIdeas, matchProducts } from '@/lib/intent';
import { useListings } from '@/lib/listings';
import { events, people, tagBySlug } from '@/lib/occasions';
import { usePopular } from '@/lib/popular';
import { useUrlState } from '@/lib/useUrlState';

interface View { occasion: string; for: string; type: string }
const everything: View = { occasion: '', for: '', type: '' };
const parse = (q: Record<string, string | string[] | undefined>): View => {
  const s = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : '');
  if (tagBySlug(s('occasion'))?.group === 'occasion') return { ...everything, occasion: s('occasion') };
  if (tagBySlug(s('for'))?.group === 'person') return { ...everything, for: s('for') };
  return interestLabel(s('type')) ? { ...everything, type: s('type') } : everything;
};
const serialise = (v: View) => Object.fromEntries(Object.entries(v).filter(([, x]) => x)) as Record<string, string>;
/** Fewer ranked gifts than this isn't much of a list, so we show our picks instead. */
const MIN_LIST = 3;

export default function PopularPage() {
  const partners = useListings();
  const popular = usePopular();
  const [v, setV] = useUrlState<View>(everything, parse, serialise);

  const { list, real } = useMemo(() => {
    const likes = (ref: string): string[] =>
      giftIdeas.find((g) => `g:${g.id}` === ref)?.likes ?? products.find((p) => `p:${p.id}` === ref)?.likes ?? partners.listings.find((l) => listingRef(l) === ref)?.likes ?? [];
    const order = v.occasion || v.for ? popular.groups[v.occasion || v.for] ?? [] : popular.all;
    const known = new Set(allRefs(partners).map((g) => g.ref)); // drops gifts that have left the site
    const ranked = order.filter((r) => known.has(r) && (!v.type || likes(r).includes(v.type)));
    if (ranked.length >= MIN_LIST) return { list: ranked.slice(0, 10).map((r) => resolveRef(r, partners)!), real: true };
    const b = { ...emptyBrief, for: v.for, occasion: v.occasion, likes: v.type ? [v.type] : [] };
    const picks = [
      ...matchProducts(b).filter((r) => !v.type || r.item.likes.includes(v.type)).slice(0, 1).map((r) => `p:${r.item.id}`),
      ...matchIdeas(b).filter((r) => !v.type || r.item.likes.includes(v.type)).map((r) => `g:${r.item.id}`),
    ];
    return { list: picks.slice(0, 10).map((r) => resolveRef(r, partners)).filter((g): g is GiftRef => !!g), real: false };
  }, [v, popular, partners]);

  const name = v.occasion ? tagBySlug(v.occasion)!.phrase : v.for ? tagBySlug(v.for)!.phrase.replace(/^my /, 'your ') : v.type ? interestLabel(v.type) : '';
  const title = `${real ? 'Most popular' : 'Our picks'}${v.type ? ` in ${name}` : name ? ` for ${name}` : ''}`;
  const find = `/find/?${new URLSearchParams(briefQuery({ ...emptyBrief, for: v.for, occasion: v.occasion, likes: v.type ? [v.type] : [] }))}`;
  const select = (k: keyof View, label: string, any: string, options: [string, string][]) => (
    <label className="block text-sm font-semibold">{label}
      <select value={v[k]} onChange={(e) => setV({ ...everything, [k]: e.target.value })} className="field mt-1 text-base font-normal">
        <option value="">{any}</option>{options.map(([x, l]) => <option key={x} value={x}>{l}</option>)}
      </select>
    </label>
  );
  return (
    <TextPage title="Popular gifts in India" heading="Popular gifts by occasion, person and type" path="/popular/"
      description="Popular gifts in India by occasion, person and type, ranked by what shoppers on UniqueIdeas.in opened or added to a wishlist in the last 30 days.">
      <p className="max-w-2xl text-lg">See popular gifts for an occasion, a person or a type of gift.</p>
      <div className="mt-6 grid gap-3 rounded-art bg-wash p-4 sm:grid-cols-3 sm:p-5">
        {select('occasion', 'By occasion', 'Choose an occasion', events.map((e) => [e.slug, e.label]))}
        {select('for', 'By person', 'Choose a person', people.map((e) => [e.slug, e.label]))}
        {select('type', 'By type of gift', 'Choose a type', interests)}
      </div>
      <div role="status">
        <h2 className="h-section mt-12">{title}</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">{real
          ? 'Ranked by how many people opened the gift at a shop or added it to a wishlist in the last 30 days.'
          : "Not enough people have chosen gifts here yet for a fair ranking. Until then, these are our suggestions, in no particular order."}</p>
      </div>
      {/* numbers only when the order means something */}
      {React.createElement(real ? 'ol' : 'ul', { className: 'mt-6 max-w-4xl border-t border-line' }, list.map((g, i) => (
        <li key={g.ref} className="flex items-start gap-4 border-b border-line py-5 sm:gap-6">
          {real && <span aria-hidden="true" className="w-10 shrink-0 text-3xl font-extrabold tabular-nums text-rani">{i + 1}</span>}
          <div className="grow">
            <h3 className="text-xl">{g.href ? <Link href={g.href} className="hover:text-rani">{g.name}</Link> : g.name}</h3>
            <p className="mt-1 text-ink-soft">{g.detail}{g.ref.startsWith('p:') && '. Made by us'}</p>
            <p className="flex flex-wrap gap-x-5">{g.links.map((l) => <ShopLink key={l.shop} shop={l.shop} item={l.item} href={l.href} className="link py-1.5 font-semibold">{l.label}<span className="sr-only"> for {g.name} (opens in a new tab)</span></ShopLink>)}</p>
          </div>
          <SaveButton id={g.ref} name={g.name} />
        </li>
      )))}
      <p className="mt-8 flex flex-wrap gap-3"><Link href={find} className="btn btn-rani">Narrow it to your person</Link><Link href="/ideas/" className="btn btn-line">Most wanted concepts</Link></p>
      <div className="mt-8"><Disclosure /></div>
      <div className="prose-plain mt-4">
        <h2>How the ranking works</h2>
        <p>A gift gets one point when someone opens it at a shop or adds it to a wishlist. Each person counts once per gift per day. We look at the last 30 days, and a gift needs at least 5 points to be ranked. We can&apos;t see what people bought. Shops can&apos;t pay for a place, and our own gifts are ranked in the same way.</p>
      </div>
    </TextPage>
  );
}
