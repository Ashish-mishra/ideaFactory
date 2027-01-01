import React from 'react';
import Link from 'next/link';
import TextPage from '@/components/TextPage';
import { Disclosure } from '@/components/IdeaRoutes';
import { useListings } from '@/lib/listings';
import { merchants } from '@/data/merchants';

const relation = { own: 'We run this shop', partner: 'Listed by agreement', open: 'Independent, no agreement with us' };

export default function ShopsPage() {
  const { shops } = useListings();
  return (
    <TextPage title="Where we send you" heading="Where we send you, and why" path="/shops/" description="The shops UniqueIdeas.in links to, which ones we run, whether we are paid, and how the gift finder decides what to suggest.">
      <div className="prose-plain text-lg">
        <p>You tell us who the gift is for. We suggest kinds of gift that suit them, then link to places that sell each one. You always buy from the shop itself.</p>
      </div>
      <h2 className="h-section mb-5 mt-12">The shops</h2>
      <ul className="max-w-4xl border-t border-line">
        {merchants.map((m) => (
          <li key={m.id} className="grid gap-x-8 gap-y-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr_14rem]">
            <h3 className="text-xl">{m.name}</h3>
            <p className="text-ink-soft">{m.about}</p>
            <p className="text-sm font-semibold sm:text-right">{relation[m.relation]}{m.paid ? '. We may earn a commission' : ''}</p>
          </li>
        ))}
        {shops.map((s) => (
          <li key={s.id} className="grid gap-x-8 gap-y-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr_14rem]">
            <h3 className="text-xl">{s.name}</h3>
            <p className="text-ink-soft">{s.about}</p>
            <p className="text-sm font-semibold sm:text-right">{relation.partner}</p>
          </li>
        ))}
      </ul>
      <div className="prose-plain">
        <h2>How we choose</h2>
        <ul>
          <li>The person, occasion and budget you give are firm. We leave out gifts that don&apos;t fit them.</li>
          <li>Their interests decide the order. More in common means higher up.</li>
          <li>If you need it within a week, we leave out pre-orders and made-to-order gifts.</li>
          <li>Our own gifts appear in their own section, labelled as ours. They don&apos;t get mixed into the other results.</li>
          <li>Listed shops add their own gifts. We check each gift, and each change to it, before it appears.</li>
          <li>The <Link href="/popular/">popular gifts</Link> lists, and sorting by popularity, count link presses and wishlist adds from shoppers. Gifts need at least 5 to be ranked.</li>
          <li>No shop can pay to move up the list.</li>
        </ul>
        <h2>What we don&apos;t do</h2>
        <p>For large shops such as Amazon we suggest kinds of gift, not particular products, so we don&apos;t quote their prices or ratings. For listed shops we show the price and delivery time the shop gave us. Check the shop&apos;s page before you buy.</p>
      </div>
      <div className="mt-6"><Disclosure /></div>
      <p className="mt-10 flex flex-wrap gap-3"><Link href="/find/" className="btn btn-rani">Find a gift</Link><Link href="/partners/" className="btn btn-line">List your shop</Link></p>
    </TextPage>
  );
}
