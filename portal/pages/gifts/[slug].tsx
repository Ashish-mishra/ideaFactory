import React from 'react';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import GiftPicture from '@/components/GiftPicture';
import ShopLink from '@/components/ShopLink';
import SaveButton from '@/components/SaveButton';
import ShareButtons from '@/components/ShareButtons';
import GoodFor from '@/components/GoodFor';
import MoreGifts from '@/components/MoreGifts';
import { brandConfig, products } from '@/data/products';
import { giftById } from '@/lib/catalogue';
import { absolute, breadcrumbSchema, productSchema } from '@/lib/schema';
import { SITE_URL, shopUrl } from '@/lib/site';

export default function ProductPage({ slug }: { slug: string }) {
  const p = products.find((x) => x.id === slug)!;
  const gift = giftById(`p:${slug}`)!;
  const brand = brandConfig[p.brand];
  const path = `/gifts/${p.id}/`;
  const trail = [{ label: 'All gifts', href: '/gifts/' }, { label: p.title, href: path }];
  const preorder = p.badge === 'Pre-Order';
  const buy = (
    <ShopLink shop={p.brand} item={p.id} href={shopUrl(p.url, p.id)} className="btn btn-rani">{preorder ? 'Pre-order' : 'Buy'} at {brand.label}</ShopLink>
  );
  return (
    <>
      <Seo title={`${p.title} — ${p.price} | UniqueIdeas.in`} description={p.description} path={path} image={absolute(p.image)}
        schema={[{ '@context': 'https://schema.org', ...productSchema(p) }, breadcrumbSchema(trail)]} />
      <div className="wrap pt-6">
        <Breadcrumbs trail={trail} />
        <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="self-start overflow-hidden rounded-art" style={{ aspectRatio: p.imageRatio }}><GiftPicture gift={gift} eager /></div>
          <div>
            <h1 className="text-4xl sm:text-5xl">{p.title}</h1>
            <p className="mt-3 text-xl text-ink-soft">{p.tagline}</p>
            <p className="mt-6 flex items-center gap-3"><span className="tag text-2xl">{p.price}</span>{p.originalPrice && <s className="text-lg text-ink-soft">{p.originalPrice}</s>}</p>
            <div className="mt-6 flex flex-wrap gap-3">{buy}<SaveButton id={gift.id} name={p.title} withLabel /></div>
            <p className="mt-4 text-ink-soft">
              {preorder ? 'This is a pre-order. Check the dispatch date on the shop page before you pay. ' : ''}
              You pay and track your order on {brand.label}, which we also run.
            </p>
            <p className="mt-8">{p.description}</p>
            <dl className="mt-6 border-t border-line">
              {p.facts.map((f) => (
                <div key={f.label} className="grid grid-cols-[8rem_1fr] gap-4 border-b border-line py-3"><dt className="font-semibold">{f.label}</dt><dd className="text-ink-soft">{f.value}</dd></div>
              ))}
              <div className="grid grid-cols-[8rem_1fr] gap-4 border-b border-line py-3"><dt className="font-semibold">Sold by</dt><dd className="text-ink-soft">{brand.label}. {brand.about}</dd></div>
            </dl>
            <div className="mt-5"><ShareButtons text={`${p.title}, ${p.price}:`} url={SITE_URL + path} /></div>
            <div className="mt-8"><GoodFor slugs={p.occasions} /></div>
          </div>
        </div>
        <MoreGifts gift={gift} />
      </div>
      {/* keeps the price and the way to buy in reach on phones */}
      <div className="sticky bottom-0 z-30 mt-10 flex items-center justify-between gap-4 border-t border-line bg-white px-5 py-3 lg:hidden">
        <span className="text-xl font-bold">{p.price}</span>{buy}
      </div>
    </>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: products.map((p) => ({ params: { slug: p.id } })), fallback: false });
export const getStaticProps: GetStaticProps = async ({ params }) => ({ props: { slug: params!.slug as string } });
