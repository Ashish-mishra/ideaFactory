import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import { Disclosure, IdeaRoutes } from '@/components/IdeaRoutes';
import GiftCard, { GiftGrid } from '@/components/GiftCard';
import ListingCards from '@/components/ListingCards';
import { matchListings, useListings } from '@/lib/listings';
import ShareButtons from '@/components/ShareButtons';
import SuggestForm from '@/components/SuggestForm';
import { breadcrumbSchema } from '@/lib/schema';
import { giftById, gifts } from '@/lib/catalogue';
import { events, people, tagBySlug } from '@/lib/occasions';
import { useUrlState } from '@/lib/useUrlState';
import { SITE_URL } from '@/lib/site';
import { briefIsEmpty, briefQuery, budgets, describeBrief, emptyBrief, interests, matchIdeas, matchProducts, parseBrief, setCurrentBrief, trackBrief, type Brief } from '@/lib/intent';

const trail = [{ label: 'Find a gift', href: '/find/' }];
const STEP = 8;

export default function FindPage() {
  const [b, setB] = useUrlState<Brief>(emptyBrief, parseBrief, briefQuery);
  const [limit, setLimit] = useState(STEP);

  const own = useMemo(() => matchProducts(b), [b]);
  const ideas = useMemo(() => matchIdeas(b), [b]);
  const partners = useListings();
  const fromShops = useMemo(() => matchListings(b, partners.listings), [b, partners]);
  const concepts = gifts.filter((g) => g.kind === 'idea' && (!b.for || g.occasions.includes(b.for)) && (!b.occasion || g.occasions.includes(b.occasion))).slice(0, 3);
  const total = own.length + ideas.length + fromShops.length;

  // count a brief once the visitor pauses, not on every change
  useEffect(() => {
    setCurrentBrief(b);
    const t = setTimeout(() => trackBrief(b, total), 2500);
    return () => clearTimeout(t);
  }, [b, total]);

  function update(patch: Partial<Brief>) {
    setB({ ...b, ...patch });
    setLimit(STEP);
  }
  const select = (k: 'for' | 'occasion' | 'budget' | 'when', label: string, options: [string, string][]) => (
    <label className="block text-sm font-semibold">{label}
      <select value={b[k]} onChange={(e) => update({ [k]: e.target.value })} className="field mt-1 text-base font-normal">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const share = `${SITE_URL}/find/?${new URLSearchParams(briefQuery(b))}`;

  return (
    <>
      <Seo title="Gift Finder India — Match by Person, Occasion and Budget | UniqueIdeas.in" path="/find/" schema={[breadcrumbSchema(trail), {
        '@context': 'https://schema.org', '@type': 'WebApplication', name: 'UniqueIdeas.in Gift Finder', url: `${SITE_URL}/find/`, applicationCategory: 'ShoppingApplication', operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' },
      }]} description="Say who the gift is for, the occasion, your budget and what they like. Get matching gift ideas with a reason for each, and links to shops that sell them." />
      <div className="bg-marigold">
        <div className="wrap pb-10 pt-6">
          <Breadcrumbs trail={trail} />
          <h1 className="h-page mt-5">Tell us about them</h1>
          <p className="mt-3 max-w-2xl text-lg">Fill in what you know. We&apos;ll match gifts from our shops and others, and tell you why each one fits.</p>
          <div className="mt-7 rounded-art bg-white p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {select('for', 'Who is it for?', [['', 'Anyone'], ...people.map((p): [string, string] => [p.slug, p.label])])}
              {select('occasion', 'Occasion', [['', 'Any occasion'], ...events.map((p): [string, string] => [p.slug, p.label])])}
              {select('budget', 'Budget', [['', 'Any budget'], ...budgets.map(([v, l]): [string, string] => [v, l[0].toUpperCase() + l.slice(1)])])}
              {select('when', 'When do you need it?', [['', 'No rush'], ['week', 'Within a week']])}
            </div>
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold">What do they like?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {interests.map(([id, label]) => (
                  <label key={id} className="cursor-pointer rounded-full border-[1.5px] border-[#a48fb0] px-4 py-2 leading-tight hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-rani">
                    <input type="checkbox" className="sr-only" checked={b.likes.includes(id)} onChange={(e) => update({ likes: e.target.checked ? [...b.likes, id] : b.likes.filter((x) => x !== id) })} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-1">
          <p role="status" className="text-lg font-semibold">{total} {total === 1 ? 'match' : 'matches'}{briefIsEmpty(b) ? '' : ` for ${describeBrief(b)}`}</p>
          {!briefIsEmpty(b) && <button type="button" onClick={() => update(emptyBrief)} className="link py-2">Start again</button>}
        </div>

        {own.length > 0 && (
          <section className="mt-10">
            <h2 className="h-section mb-6">From our own shops</h2>
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {own.map(({ item, reason }) => (
                <li key={item.id}><GiftCard gift={giftById(`p:${item.id}`)!} />{reason && <p className="mt-1 text-sm font-semibold text-leaf">{reason}</p>}</li>
              ))}
            </ul>
            {b.when && <p className="mt-4 text-sm text-ink-soft">Delivery takes 3 to 5 days in Delhi NCR and 5 to 7 days elsewhere, so order today if you need it within a week.</p>}
          </section>
        )}

        {fromShops.length > 0 && (
          <section className="mt-16">
            <h2 className="h-section">From listed shops</h2>
            <p className="mb-6 mt-2 max-w-2xl text-ink-soft">Independent shops we&apos;ve checked. They set the price and delivery time, so confirm both on their page.</p>
            <ListingCards items={fromShops.slice(0, limit + 1)} shops={partners.shops} />
          </section>
        )}

        {ideas.length > 0 && (
          <section className="mt-16">
            <h2 className="h-section">{own.length ? 'More ideas, from other shops' : 'Ideas, and where to buy them'}</h2>
            <div className="mb-6 mt-2"><Disclosure /></div>
            <IdeaRoutes ideas={ideas.slice(0, limit)} budget={b.budget} />
            {(ideas.length > limit || fromShops.length > limit + 1) && <button type="button" onClick={() => setLimit(limit + STEP)} className="btn btn-line mt-8">Show more ideas</button>}
            {!!b.budget && <p className="mt-6 max-w-2xl text-sm text-ink-soft">We add your budget to the search, but shops set their own prices. Check before you buy.</p>}
          </section>
        )}

        {total === 0 && (
          <div className="mt-10 rounded-art bg-wash p-8 sm:p-10">
            <p className="text-xl font-bold">We don&apos;t have a match for that yet</p>
            <p className="mt-1 max-w-xl text-ink-soft">Try a higher budget or a different occasion.{b.for && <> Our <Link href={`/${b.for}/`} className="link">guide for {tagBySlug(b.for)?.label.replace(/^For /, '').toLowerCase()}</Link> also has ideas that cost little or nothing.</>}</p>
            <button type="button" onClick={() => update({ budget: '', occasion: '', when: '' })} className="btn btn-ink mt-5">Widen the search</button>
          </div>
        )}

        {!briefIsEmpty(b) && total > 0 && (
          <section className="mt-12"><p className="font-semibold">Choosing with someone? Send them these matches.</p><ShareButtons text={`Help me choose ${describeBrief(b)}:`} url={share} /></section>
        )}

        {concepts.length > 0 && (
          <section className="mt-20">
            <h2 className="h-section">Not on sale yet</h2>
            <p className="mb-8 mt-2 text-ink-soft">Gifts we could make for this. Vote if you would have bought one.</p>
            <GiftGrid gifts={concepts} />
          </section>
        )}
      </div>
      <SuggestForm />
    </>
  );
}
