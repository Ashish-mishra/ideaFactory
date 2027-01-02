import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Nav';
import { events, people, styles } from '@/lib/occasions';
import { brandConfig } from '@/data/products';
import { shopUrl } from '@/lib/site';

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><p className="font-bold">{title}</p><ul className="mt-2 space-y-1.5 text-white/80 [&_a:hover]:text-marigold">{children}</ul></div>;
}

export default function Footer() {
  return (
    <footer className="mt-24 bg-ink text-white [&_:focus-visible]:outline-marigold">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-3 max-w-xs text-white/80">Gifts you can order today, and the ones you can vote for next.</p>
        </div>
        <Column title="By person">{people.map((t) => <li key={t.slug}><Link href={`/${t.slug}/`}>{t.label}</Link></li>)}</Column>
        <Column title="By occasion">{[...events, ...styles].map((t) => <li key={t.slug}><Link href={`/${t.slug}/`}>{t.label}</Link></li>)}</Column>
        <Column title="Explore">
          <li><Link href="/find/">Find a gift</Link></li>
          <li><Link href="/gifts/">All gifts</Link></li>
          <li><Link href="/ideas/">Vote for next</Link></li>
          <li><Link href="/occasions/">Gifting dates</Link></li>
          <li><Link href="/popular/">Popular gifts</Link></li>
          <li><Link href="/wishlists/">Make a wishlist</Link></li>
          <li><Link href="/saved/">Saved gifts</Link></li>
        </Column>
        <Column title="About">
          <li><Link href="/about/">About us</Link></li>
          <li><Link href="/help/">Help</Link></li>
          <li><Link href="/shops/">Where we send you</Link></li>
          <li><Link href="/partners/">List your shop</Link></li>
          <li><Link href="/shop-account/">Shop sign-in</Link></li>
          <li><Link href="/privacy/">Privacy</Link></li>
          <li><Link href="/terms/">Terms</Link></li>
          {Object.entries(brandConfig).map(([k, b]) => (
            <li key={k}><a href={shopUrl(b.siteUrl, 'footer')} target="_blank" rel="noopener noreferrer">{b.label}</a></li>
          ))}
        </Column>
      </div>
    </footer>
  );
}
