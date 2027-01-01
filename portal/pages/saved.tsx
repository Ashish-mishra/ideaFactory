import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import ShareButtons from '@/components/ShareButtons';
import { GiftGrid } from '@/components/GiftCard';
import { IdeaRoutes } from '@/components/IdeaRoutes';
import ListingCards from '@/components/ListingCards';
import { giftIdeas, type GiftIdea } from '@/data/giftIdeas';
import { giftById, type GiftItem } from '@/lib/catalogue';
import { listingRef } from '@/lib/giftRefs';
import { useListings } from '@/lib/listings';
import { SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';

/** The visitor's own list, or someone else's when opened from a shared link (?list=p:slug,i:slug). */
export default function SavedPage() {
  const router = useRouter();
  const { ready, saved } = useStore();
  const shared = typeof router.query.list === 'string' ? router.query.list.split(',') : null;
  const partners = useListings();
  const ids = [...new Set(shared ?? saved)];
  const list = ids.map(giftById).filter((g): g is GiftItem => !!g);
  const ideas = ids.map((i) => giftIdeas.find((g) => `g:${g.id}` === i)).filter((g): g is GiftIdea => !!g);
  const listings = partners.listings.filter((l) => ids.includes(listingRef(l)));
  const all = ids.filter((i) => list.some((g) => g.id === i) || ideas.some((g) => `g:${g.id}` === i) || listings.some((l) => listingRef(l) === i));
  const url = `${SITE_URL}/saved/?list=${encodeURIComponent(all.join(','))}`;
  const title = shared ? 'A wishlist for you' : 'Saved gifts';

  return (
    <>
      <Seo title={`${title} | UniqueIdeas.in`} description="Gifts saved for later." path="/saved/" noindex />
      <div className="wrap min-h-[60vh] pt-6">
        <Breadcrumbs trail={[{ label: title, href: '/saved/' }]} />
        <h1 className="h-page mt-5">{title}</h1>
        {ready && router.isReady && (all.length ? (
          <>
            <div className="mb-8 mt-3">
              {shared
                ? <p className="text-ink-soft">Someone shared these gifts with you. Save any you like to <Link href="/saved/" className="link">your own list</Link>.</p>
                : <><p className="text-ink-soft">Kept in this browser. Make a wishlist to give it a name, add gifts from other shops and let friends mark what they&apos;re getting.</p><p className="mt-4"><Link href="/wishlists/" className="btn btn-rani">Make a wishlist</Link></p><p className="mt-5 font-semibold">Or send a quick copy of these gifts</p><ShareButtons text="Here's my gift wishlist:" url={url} /></>}
            </div>
            {list.length > 0 && <GiftGrid gifts={list} heading="h2" />}
            {listings.length > 0 && <section className="mt-14"><h2 className="h-section mb-5">From listed shops</h2><ListingCards items={listings.map((item) => ({ item, reason: '' }))} shops={partners.shops} /></section>}
            {ideas.length > 0 && <section className="mt-14"><h2 className="h-section mb-5">Ideas to buy elsewhere</h2><IdeaRoutes ideas={ideas.map((item) => ({ item, reason: '' }))} /></section>}
          </>
        ) : (
          <div className="mt-8 rounded-art bg-wash p-8 sm:p-10">
            <p className="text-xl font-bold">{shared ? 'This list is empty' : 'Nothing saved yet'}</p>
            <p className="mt-1 text-ink-soft">{shared ? 'The gifts on it may have been removed from the site.' : 'Press the heart on any gift to keep it here. You can share the list as a wishlist.'}</p>
            <Link href="/gifts/" className="btn btn-ink mt-5">Browse all gifts</Link>
          </div>
        ))}
      </div>
    </>
  );
}
