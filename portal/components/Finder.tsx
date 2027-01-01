import React, { useState } from 'react';
import Link from 'next/link';
import Icon from '@/components/Icon';
import GiftCard from '@/components/GiftCard';
import { gifts } from '@/lib/catalogue';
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
  const [when, setWhen] = useState('');

  const matches = gifts.filter((g) =>
    (!who || g.occasions.includes(who)) && (!event || g.occasions.includes(event)) && (!when || g.kind === when));
  const qs = new URLSearchParams(Object.entries({ for: who, occasion: event, show: when }).filter(([, v]) => v)).toString();

  return (
    <section aria-label="Gift finder">
      <div className="bg-marigold pb-44 pt-10 sm:pb-52 sm:pt-16">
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
          <span className="sm:whitespace-nowrap">that I can{' '}
            <Blank label="Do you need it now?" value={when} onChange={setWhen}>
              <option value="">order or vote for</option>
              <option value="product">order today</option>
              <option value="idea">vote for next</option>
            </Blank>
          </span>
        </div>
      </div>
      <div className="wrap -mt-36 sm:-mt-40">
        {matches.length > 0 ? (
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {matches.slice(0, 3).map((g, i) => (
              <li key={g.id} className={i === 2 ? 'sm:max-lg:hidden' : ''}><GiftCard gift={g} heading="h2" /></li>
            ))}
          </ul>
        ) : (
          <div className="rounded-art bg-wash p-8 sm:p-10">
            <p className="text-xl font-bold">Nothing to order for that yet</p>
            <p className="mt-1 max-w-xl text-ink-soft">We have concepts that fit. Vote for one and we&apos;ll know to make it sooner.</p>
            <button type="button" onClick={() => setWhen('idea')} className="btn btn-ink mt-5">Show concepts</button>
          </div>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          {matches.length > 0 && (
            <Link href={`/gifts/${qs ? `?${qs}` : ''}`} className="btn btn-ink">
              {matches.length === 1 ? 'See this gift in the catalogue' : `See all ${matches.length} gifts`}
            </Link>
          )}
          <p role="status" className="text-ink-soft">{matches.length} {matches.length === 1 ? 'gift matches' : 'gifts match'}</p>
        </div>
      </div>
    </section>
  );
}
