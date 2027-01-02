import React, { useEffect } from 'react';
import Link from 'next/link';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import { GiftGrid } from '@/components/GiftCard';
import Faq from '@/components/Faq';
import { type OccasionPage, occasionPages, getOccasionBySlug } from '@/lib/occasionPages';
import { answers } from '@/lib/answers';
import { Disclosure, IdeaRoutes } from '@/components/IdeaRoutes';
import { emptyBrief, matchIdeas, setCurrentBrief } from '@/lib/intent';
import ListingCards from '@/components/ListingCards';
import { matchListings, useListings } from '@/lib/listings';
import { gifts } from '@/lib/catalogue';
import { tagBySlug } from '@/lib/occasions';
import { products } from '@/data/products';
import { articleSchema, breadcrumbSchema, faqSchema, productSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

export default function OccasionRoute({ page, quick }: { page: OccasionPage; quick: { question: string; answer: string } }) {
  const path = `/${page.slug}/`;
  const trail = [{ label: page.h1, href: path }];
  const here = gifts.filter((g) => g.occasions.includes(page.slug));
  const now = here.filter((g) => g.kind === 'product');
  const next = here.filter((g) => g.kind === 'idea');
  const onSale = products.filter((p) => p.occasions.includes(page.slug));
  const filter = tagBySlug(page.slug)?.group === 'person' ? 'for' : 'occasion';

  const group = tagBySlug(page.slug)?.group;
  const brief = {
    ...emptyBrief,
    for: group === 'person' ? page.slug : '',
    occasion: group === 'occasion' ? page.slug : '',
    budget: page.slug === 'unique-gifts-under-500' ? '500' : '',
  };
  // "Personalised" is a style rather than a brief, so list the made-to-order ideas there
  const routed = matchIdeas(brief).filter((r) => page.slug !== 'personalized-gifts' || /personalised|custom/.test(r.item.query)).map((r) => ({ ...r, reason: '' }));
  const partners = useListings();
  const fromShops = page.slug === 'personalized-gifts' ? [] : matchListings(brief, partners.listings).slice(0, 6).map((r) => ({ ...r, reason: '' }));
  const findUrl = brief.for ? `/find/?for=${brief.for}` : brief.occasion ? `/find/?occasion=${brief.occasion}` : brief.budget ? `/find/?budget=${brief.budget}` : '/find/';
  useEffect(() => setCurrentBrief({ ...emptyBrief, for: group === 'person' ? page.slug : '', occasion: group === 'occasion' ? page.slug : '' }), [group, page.slug]);
  const updated = new Date(`${page.updated}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const schema: object[] = [articleSchema({ title: page.h1, description: page.description, path, updated: page.updated }), faqSchema([{ q: quick.question, a: quick.answer }, ...page.faq]), breadcrumbSchema(trail)];
  if (onSale.length) {
    schema.push({
      '@context': 'https://schema.org', '@type': 'ItemList', name: page.h1, description: page.description, url: SITE_URL + path,
      itemListElement: onSale.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: productSchema(p) })),
    });
  }

  return (
    <>
      <Seo title={page.title} description={page.description} path={path} schema={schema} />
      <div className="bg-marigold-soft">
        <div className="wrap pb-12 pt-6 sm:pb-16">
          <Breadcrumbs trail={trail} />
          <h1 className="h-page mt-6 max-w-4xl">{page.h1}</h1>
          <p className="mt-4 max-w-2xl text-lg">{page.intro}</p>
          <p className="mt-4 text-sm">By the <Link href="/about/" className="link">UniqueIdeas.in team</Link>. Updated <time dateTime={page.updated}>{updated}</time>.</p>
        </div>
      </div>

      <div className="wrap">
        <section className="mt-12 grid gap-6 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
          <div>
            <h2 className="text-2xl sm:text-3xl">{quick.question}</h2>
            <p className="mt-3 text-lg">{quick.answer}</p>
          </div>
          <div className="self-start rounded-art bg-wash p-6">
            <p className="text-xl font-bold">Know what they like?</p>
            <p className="mt-1 text-ink-soft">Add their interests and your budget to narrow this down.</p>
            <Link href={findUrl} className="btn btn-rani mt-4">Find a gift</Link>
            {group !== 'style' && <p className="mt-3"><Link href={`/popular/?${group === 'person' ? 'for' : 'occasion'}=${page.slug}`} className="link">See what&apos;s popular</Link></p>}
          </div>
        </section>

        {now.length > 0 && (
          <section className="mt-14">
            <h2 className="h-section">Order now</h2>
            <p className="mb-8 mt-2 text-ink-soft">From CreateMyGift and BoxTales, which we also run.</p>
            <GiftGrid gifts={now} />
          </section>
        )}

        {page.guide && (
          <section className="mt-20 grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {page.guide.map((g) => (
              <div key={g.heading}>
                <h2 className="text-2xl sm:text-3xl">{g.heading}</h2>
                {g.body.map((para) => <p key={para} className="mt-4 text-ink-soft">{para}</p>)}
              </div>
            ))}
          </section>
        )}

        {fromShops.length > 0 && (
          <section className="mt-20">
            <h2 className="h-section">From listed shops</h2>
            <p className="mb-6 mt-2 max-w-2xl text-ink-soft">Independent shops we&apos;ve checked. They set the price and delivery time, so confirm both on their page.</p>
            <ListingCards items={fromShops} shops={partners.shops} />
          </section>
        )}

        {routed.length > 0 && (
          <section className="mt-20">
            <h2 className="h-section">Where to buy more ideas</h2>
            <div className="mb-6 mt-2"><Disclosure /></div>
            <IdeaRoutes ideas={routed.slice(0, 8)} budget={brief.budget} />
            {routed.length > 8 && <Link href={findUrl} className="btn btn-line mt-8">See all {routed.length} ideas</Link>}
          </section>
        )}

        {page.ideas && (
          <section className="mt-20 rounded-art bg-wash p-6 sm:p-10">
            <h2 className="h-section">Ideas from anywhere</h2>
            <p className="mt-2 text-ink-soft">Good gifts we don&apos;t sell, including some that cost nothing.</p>
            <ul className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2">
              {page.ideas.map((i) => <li key={i.title}><h3 className="text-xl">{i.title}</h3><p className="mt-1 text-ink-soft">{i.why}</p></li>)}
            </ul>
          </section>
        )}

        {next.length > 0 && (
          <section className="mt-20">
            <h2 className="h-section">Vote for what we make next</h2>
            <p className="mb-8 mt-2 text-ink-soft">Concepts that suit this, not on sale yet.</p>
            <GiftGrid gifts={next.slice(0, 6)} />
            {next.length > 6 && <Link href={`/gifts/?${filter}=${page.slug}`} className="btn btn-ink mt-10">See all {here.length} gifts for this</Link>}
          </section>
        )}

        <section className="mt-20"><h2 className="h-section mb-6">Questions</h2><Faq items={page.faq} /></section>

        <section className="mt-16 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-2xl">Related guides</h2>
            <ul className="mt-3 flex flex-wrap gap-x-5">
              {(page.related ?? []).map((s) => <li key={s}><Link href={`/${s}/`} className="link inline-block py-1.5">{tagBySlug(s)?.label}</Link></li>)}
            </ul>
          </div>
          {page.reads && (
            <div>
              <h2 className="text-2xl">Further reading</h2>
              <ul className="mt-3">{page.reads.map((r) => <li key={r.url}><a href={r.url} className="link inline-block py-1.5">{r.label}</a></li>)}</ul>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: occasionPages.map((p) => ({ params: { occasion: p.slug } })), fallback: false });
export const getStaticProps: GetStaticProps = async ({ params }) => {
  const page = getOccasionBySlug(params!.occasion as string);
  return page ? { props: { page, quick: answers[page.slug] } } : { notFound: true };
};
