import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import ShareButtons from '@/components/ShareButtons';
import { GiftGrid } from '@/components/GiftCard';
import { giftById, type GiftItem } from '@/lib/catalogue';
import { SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';

/** The visitor's own list, or someone else's when opened from a shared link (?list=p:slug,i:slug). */
export default function SavedPage() {
  const router = useRouter();
  const { ready, saved } = useStore();
  const shared = typeof router.query.list === 'string' ? router.query.list.split(',') : null;
  const list = [...new Set(shared ?? saved)].map(giftById).filter((g): g is GiftItem => !!g);
  const url = `${SITE_URL}/saved/?list=${encodeURIComponent(list.map((g) => g.id).join(','))}`;
  const title = shared ? 'A wishlist for you' : 'Saved gifts';

  return (
    <>
      <Seo title={`${title} | UniqueIdeas.in`} description="Gifts saved for later." path="/saved/" noindex />
      <div className="wrap min-h-[60vh] pt-6">
        <Breadcrumbs trail={[{ label: title, href: '/saved/' }]} />
        <h1 className="h-page mt-5">{title}</h1>
        {ready && router.isReady && (list.length ? (
          <>
            <div className="mb-8 mt-3">
              {shared
                ? <p className="text-ink-soft">Someone shared these gifts with you. Save any you like to <Link href="/saved/" className="link">your own list</Link>.</p>
                : <><p className="text-ink-soft">Kept in this browser. Send the list to drop a hint, or to choose a gift together.</p><ShareButtons text="Here's my gift wishlist:" url={url} /></>}
            </div>
            <GiftGrid gifts={list} heading="h2" />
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
