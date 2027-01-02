import React from 'react';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import GiftPicture from '@/components/GiftPicture';
import SaveButton from '@/components/SaveButton';
import ShareButtons from '@/components/ShareButtons';
import VotePanel from '@/components/VotePanel';
import GoodFor from '@/components/GoodFor';
import MoreGifts from '@/components/MoreGifts';
import { ideas } from '@/data/ideas';
import { brandConfig } from '@/data/products';
import { giftById } from '@/lib/catalogue';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

export default function IdeaPage({ slug }: { slug: string }) {
  const idea = ideas.find((x) => x.slug === slug)!;
  const gift = giftById(`i:${slug}`)!;
  const path = `/ideas/${slug}/`;
  const trail = [{ label: 'Vote for next', href: '/ideas/' }, { label: idea.name, href: path }];
  const details = [
    ['How it would work', idea.howItWorks],
    ['Who it suits', idea.forWho],
    ['What we would do differently', idea.whyDifferent],
  ];
  return (
    <>
      <Seo title={`${idea.name} — Gift Concept | UniqueIdeas.in`} description={`${idea.tagline} A gift concept you can vote for. ${idea.forWho}`} path={path} schema={[breadcrumbSchema(trail)]} />
      <div className="wrap pt-6">
        <Breadcrumbs trail={trail} />
        <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-16">
          <figure className="self-start">
            <div className="aspect-[13/10] overflow-hidden rounded-art"><GiftPicture gift={gift} eager /></div>
            <figcaption className="mt-2 text-sm text-ink-soft">An illustration of the concept, not a photo of a finished product.</figcaption>
          </figure>
          <div>
            <h1 className="text-4xl sm:text-5xl">{idea.name}</h1>
            <p className="mt-3 text-xl text-ink-soft">{idea.tagline}</p>
            <p className="mt-5">{idea.description}</p>
            <p className="mt-5 font-semibold">Not on sale yet. If we make it, {brandConfig[idea.brand].label} will sell it.</p>
            <div className="mt-6"><VotePanel key={slug} slug={slug} name={idea.name}><SaveButton id={gift.id} name={idea.name} withLabel /></VotePanel></div>
            <div className="mt-4"><ShareButtons text={`Would you buy this? ${idea.name}:`} url={SITE_URL + path} /></div>
          </div>
        </div>
        <div className="mt-16 grid gap-8 border-t border-line pt-10 md:grid-cols-3">
          {details.map(([h, body]) => <section key={h}><h2 className="text-2xl">{h}</h2><p className="mt-2 text-ink-soft">{body}</p></section>)}
        </div>
        <div className="mt-10"><GoodFor slugs={idea.occasions} /></div>
        <MoreGifts gift={gift} />
      </div>
    </>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: ideas.map((i) => ({ params: { slug: i.slug } })), fallback: false });
export const getStaticProps: GetStaticProps = async ({ params }) => ({ props: { slug: params!.slug as string } });
