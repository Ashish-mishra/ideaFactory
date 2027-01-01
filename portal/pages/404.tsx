import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GiftGrid } from '@/components/GiftCard';
import { gifts } from '@/lib/catalogue';

export default function NotFound() {
  return (
    <>
      <Head><title>Page not found | UniqueIdeas.in</title><meta name="robots" content="noindex" /></Head>
      <div className="wrap pt-16">
        <h1 className="h-page">This page doesn&apos;t exist</h1>
        <p className="mt-4 max-w-xl text-lg text-ink-soft">The link may be old, or the address may have a typo. These are good places to start again.</p>
        <p className="mb-14 mt-6 flex flex-wrap gap-3"><Link href="/gifts/" className="btn btn-ink">Browse all gifts</Link><Link href="/" className="btn btn-line">Go to the home page</Link></p>
        <GiftGrid gifts={gifts.slice(0, 3)} heading="h2" />
      </div>
    </>
  );
}
