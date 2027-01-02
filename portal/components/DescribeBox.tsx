import React, { useEffect, useRef, useState } from 'react';
import ShopLink from '@/components/ShopLink';
import { merchantById } from '@/data/merchants';
import { describeBrief, trackSearch, type Brief } from '@/lib/intent';
import { tagBySlug } from '@/lib/occasions';
import { gotSomething, understand, type Understood } from '@/lib/understand';

const examples = ['Birthday gift for my mom who loves plants', 'Rakhi gift for my brother under 1000', 'Something for a 6 year old, needed this week', 'Wedding gift under 3000'];

/** What to type into a shop's own search for the words we have no gifts for. */
function shopSearch({ brief, rest }: Understood): string {
  const person = tagBySlug(brief.for)?.phrase.replace(/^(my|a) /, '');
  return [...rest, 'gift', person && `for ${person}`, brief.budget && `under ${brief.budget}`].filter(Boolean).join(' ');
}

/** Free-text way into the finder. Fills in the answers below, which the visitor can then change. */
export default function DescribeBox({ onBrief }: { onBrief: (b: Brief) => void }) {
  const [text, setText] = useState('');
  const [read, setRead] = useState<Understood | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (window.location.hash === '#describe') input.current?.focus(); }, []);

  function run(t: string) {
    setText(t);
    const u = understand(t);
    setRead(u);
    if (gotSomething(u)) onBrief(u.brief);
    if (u.rest.length) trackSearch(u.rest.join(' '), 0);
  }
  return (
    <div id="describe" className="mb-6 border-b border-line pb-6">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(text); }}>
        <label htmlFor="describe-text" className="font-semibold">In your own words</label>
        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <input ref={input} id="describe-text" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="Gift for my dad who loves gardening, under 1000" className="field" />
          <button type="submit" className="btn btn-ink shrink-0">Find gifts</button>
        </div>
      </form>
      {!read && (
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm"><span className="text-ink-soft">For example:</span>
          {examples.map((x) => <button key={x} type="button" onClick={() => run(x)} className="link py-1 text-left">{x}</button>)}
        </div>
      )}
      {read && (
        <div role="status" className="mt-3">
          {gotSomething(read) ? <p>We read that as <strong>{describeBrief(read.brief)}</strong>. Change anything below.</p>
            : !read.rest.length && <p>Tell us a little more, such as who it&apos;s for, the occasion or what they like. Or use the lists below.</p>}
          {read.rest.length > 0 && (
            <p className="mt-1">We don&apos;t have ideas for <strong>{read.rest.join(', ')}</strong> yet. Look for it at a shop:{' '}
              {['amazon', 'flipkart'].map((s) => <ShopLink key={s} shop={s} item="own-words" href={merchantById(s)!.search!(shopSearch(read))} className="link mr-4 inline-block py-1 font-semibold">{merchantById(s)!.action}</ShopLink>)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
