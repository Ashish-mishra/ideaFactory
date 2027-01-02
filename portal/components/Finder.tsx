import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from '@/components/Icon';
import GiftCard from '@/components/GiftCard';
import { giftById, gifts } from '@/lib/catalogue';
import { briefQuery, budgets, emptyBrief, matchIdeas, matchProducts, setCurrentBrief } from '@/lib/intent';
import { events, people } from '@/lib/occasions';

function Blank({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <span className="blank">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
      <Icon name="down" className="" />
    </span>
  );
}

/** The home page hero: a sentence with blanks that filters the real catalogue as you fill it in. */
export default function Finder() {
  const [who, setWho] = useState('');
  const [event, setEvent] = useState('');
  const [budget, setBudget] = useState('');

  const brief = { ...emptyBrief, for: who, occasion: event, budget };
  const own = matchProducts(brief);
  const total = own.length + matchIdeas(brief).length;
  const qs = new URLSearchParams(briefQuery(brief)).toString();
  // show what we sell first, then concepts that suit the same person and occasion
  const preview = [
    ...own.map((o) => giftById(`p:${o.item.id}`)!),
    ...gifts.filter((g) => g.kind === 'idea' && (!who || g.occasions.includes(who)) && (!event || g.occasions.includes(event))),
  ].slice(0, 3);
  useEffect(() => setCurrentBrief({ ...emptyBrief, for: who, occasion: event, budget }), [who, event, budget]);

  return (
    <section aria-label="Gift finder">
      <div className="bg-marigold pb-56 pt-10 sm:pb-64 sm:pt-16">
        <div className="wrap font-bold leading-[1.38] tracking-[-0.02em] [font-size:clamp(1.62rem,4.7vw,3.75rem)] [font-stretch:122%]">
          <h1 className="inline [font:inherit] [font-stretch:inherit]">Find a unique gift</h1>{' '}
          <span className="sm:whitespace-nowrap">for{' '}
            <Blank label="Who is it for?" value={who} onChange={setWho}>
              <option value="">anyone</option>
              {people.map((p) => <option key={p.slug} value={p.slug}>{p.phrase}</option>)}
            </Blank>
          </span>{' '}
          <span className="sm:whitespace-nowrap">for{' '}
            <Blank label="What is the occasion?" value={event} onChange={setEvent}>
              <option value="">any occasion</option>
              {events.map((p) => <option key={p.slug} value={p.slug}>{p.phrase}</option>)}
            </Blank>
          </span>{' '}
          <span className="sm:whitespace-nowrap">
            <Blank label="What is your budget?" value={budget} onChange={setBudget}>
              <option value="">at any price</option>
              {budgets.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Blank>
          </span>
        </div>
      </div>
      <div className="wrap -mt-48 sm:-mt-54">
        <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href={`/find/${qs ? `?${qs}` : ''}`} className="btn btn-ink">{total ? `See ${total} ${total === 1 ? 'match' : 'matches'}` : 'Widen the search'}</Link>
          <Link href="/find/#describe" className="link py-2 font-semibold">Describe them in your own words</Link>
          <p role="status" className="sr-only">{total} {total === 1 ? 'gift matches' : 'gifts match'}</p>
        </div>
        {preview.length > 0 && (
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {preview.map((g, i) => (
              <li key={g.id} className={i === 2 ? 'sm:max-lg:hidden' : ''}><GiftCard gift={g} heading="h2" /></li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
