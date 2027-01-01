import React from 'react';
import { merchantById } from '@/data/merchants';
import { trackClick } from '@/lib/intent';

/** Every link that hands a visitor to a shop. Counts the click and labels the link honestly for search engines. */
export default function ShopLink({ shop, item, href, className, children }: { shop: string; item: string; href: string; className?: string; children: React.ReactNode }) {
  const m = merchantById(shop);
  const rel = ['noopener', m?.paid && 'sponsored', m?.relation !== 'own' && 'nofollow'].filter(Boolean).join(' ');
  return (
    <a href={href} target="_blank" rel={rel} className={className} onClick={() => trackClick(shop, item)} onAuxClick={(e) => { if (e.button === 1) trackClick(shop, item); }}>
      {children}
    </a>
  );
}
