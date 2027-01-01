import React from 'react';
import Link from 'next/link';
import Seo from '@/components/Seo';
import ShopLink from '@/components/ShopLink';
import Finder from '@/components/Finder';
import GiftPicture from '@/components/GiftPicture';
import { GiftGrid } from '@/components/GiftCard';
import GiftDates from '@/components/GiftDates';
import SuggestForm from '@/components/SuggestForm';
import Faq from '@/components/Faq';
import { brandConfig, products } from '@/data/products';
import { giftById, gifts, voteKey } from '@/lib/catalogue';
import { events, people } from '@/lib/occasions';
import { helpFaq } from '@/lib/help';
import { organizationSchema, productSchema } from '@/lib/schema';
import { SITE_NAME, SITE_URL, shopUrl } from '@/lib/site';
import { useStore } from '@/lib/store';

const TITLE = 'Unique Gift Ideas India — Available Now & Coming Next';
const DESCRIPTION =
  'Unique gift ideas for every occasion: personalised keepsakes you can order today, plus new concepts we are building next. Vote for the ones you want.';

const schema = [
  { '@context': 'https://schema.org', ...organizationSchema },
  {
    '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/`, description: DESCRIPTION,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/gifts/?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Unique gifts to order now', url: `${SITE_URL}/`,
    itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: productSchema(p) })),
  },
];

const steps = [
  { title: 'You vote', body: "Press “I'd buy this” on any concept. There's no account and nothing to pay." },
  { title: 'We make the favourites', body: 'The concepts with the most votes get built first.' },
  { title: 'You order it', body: 'Finished gifts go on sale at CreateMyGift or BoxTales.' },
];

export default function HomePage() {
  const { counts } = useStore();
  const wanted = gifts.filter((g) => g.kind === 'idea')
    .sort((a, b) => (counts[voteKey(b.slug)] ?? 0) - (counts[voteKey(a.slug)] ?? 0)).slice(0, 6);

  return (
    <>
      <Seo title={TITLE} description={DESCRIPTION} path="/" schema={schema} />
      <Finder />

      <section className="wrap mt-24">
        <h2 className="h-section">Order now</h2>
        <p className="mt-2 max-w-xl text-ink-soft">Made by us and shipped across India. Need something else? <Link href="/find/" className="link">Search other shops too</Link>.</p>
        <div className="mt-8 space-y-8">
          {products.map((p, i) => (
            <article key={p.id} className="grid overflow-hidden rounded-art bg-wash md:grid-cols-2">
              <Link href={`/gifts/${p.id}/`} tabIndex={-1} aria-hidden="true" className={`block aspect-[4/3] md:aspect-auto md:h-[26rem] ${i % 2 ? 'md:order-2' : ''}`}>
                <GiftPicture gift={giftById(`p:${p.id}`)!} />
              </Link>
              <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-14">
                <h3 className="text-3xl"><Link href={`/gifts/${p.id}/`} className="hover:text-rani">{p.title}</Link></h3>
                <p className="mt-3 text-ink-soft">{p.description}</p>
                <p className="mt-5 flex items-center gap-3"><span className="tag text-xl [--hole:var(--color-wash)]">{p.price}</span>{p.originalPrice && <s className="text-ink-soft">{p.originalPrice}</s>}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ShopLink shop={p.brand} item={p.id} href={shopUrl(p.url, `home-${p.id}`)} className="btn btn-rani">
                    {p.badge === 'Pre-Order' ? 'Pre-order' : 'Buy'} at {brandConfig[p.brand].label}
                  </ShopLink>
                  <Link href={`/gifts/${p.id}/`} className="btn btn-line">See details</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="h-section">Decide what we make next</h2>
            <p className="mt-2 max-w-xl text-ink-soft">These are concepts, not on sale yet. The most wanted come first.</p>
          </div>
          <Link href="/ideas/" className="btn btn-line">See all {gifts.filter((g) => g.kind === 'idea').length} concepts</Link>
        </div>
        <div className="mt-8"><GiftGrid gifts={wanted} /></div>
        <ol className="mt-14 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="text-3xl font-bold leading-none text-rani [font-stretch:118%]">{i + 1}</span>
              <div><h3 className="text-xl">{s.title}</h3><p className="mt-1 text-ink-soft">{s.body}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap mt-24">
        <h2 className="h-section mb-8">Coming up</h2>
        <GiftDates />
      </section>

      <section className="wrap mt-24">
        <h2 className="h-section">Gift guides</h2>
        <p className="mt-2 max-w-xl text-ink-soft">How to choose well, including ideas that cost nothing.</p>
        <ul className="mt-8 grid grid-cols-2 gap-x-6 border-t border-line sm:grid-cols-3 lg:grid-cols-4">
          {[...people, ...events].map((t) => (
            <li key={t.slug} className="border-b border-line">
              <Link href={`/${t.slug}/`} className="block py-4 text-lg font-bold hover:text-rani sm:text-xl">{t.label}</Link>
            </li>
          ))}
        </ul>
      </section>

      <SuggestForm />

      <section className="wrap mt-24">
        <h2 className="h-section mb-6">Questions</h2>
        <Faq items={helpFaq.slice(0, 5)} />
        <Link href="/help/" className="link mt-5 inline-block">More help</Link>
      </section>
    </>
  );
}
