import React from 'react';
import Link from 'next/link';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import { GiftGrid } from '@/components/GiftCard';
import Faq from '@/components/Faq';
import { type OccasionPage, occasionPages, getOccasionBySlug } from '@/lib/occasionPages';
import { gifts } from '@/lib/catalogue';
import { tagBySlug } from '@/lib/occasions';
import { products } from '@/data/products';
import { breadcrumbSchema, faqSchema, productSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

export default function OccasionRoute({ page }: { page: OccasionPage }) {
  const path = `/${page.slug}/`;
  const trail = [{ label: page.h1, href: path }];
  const here = gifts.filter((g) => g.occasions.includes(page.slug));
  const now = here.filter((g) => g.kind === 'product');
  const next = here.filter((g) => g.kind === 'idea');
  const onSale = products.filter((p) => p.occasions.includes(page.slug));
  const filter = tagBySlug(page.slug)?.group === 'person' ? 'for' : 'occasion';

  const schema: object[] = [faqSchema(page.faq), breadcrumbSchema(trail)];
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
        </div>
      </div>

      <div className="wrap">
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
  return page ? { props: { page } } : { notFound: true };
};
