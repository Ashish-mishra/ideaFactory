import { giftIdeas } from '@/data/giftIdeas';
import { merchantById } from '@/data/merchants';
import { products } from '@/data/products';
import { giftById, gifts } from '@/lib/catalogue';
import { ideaUrl } from '@/lib/intent';
import { rupeeText, type Listings } from '@/lib/listings';
import { shopUrl } from '@/lib/site';

/**
 * One short id for anything on the site that can be saved or put on a wishlist:
 * p:<slug> product, i:<slug> concept, g:<id> gift idea, l:<shop>/<id> listed shop's gift.
 */
export interface GiftRef {
  ref: string;
  name: string;
  detail: string;
  href?: string;
  links: { shop: string; item: string; href: string; label: string }[];
  /** Concepts can be wished for but not bought yet. */
  buyable: boolean;
}

export const listingRef = (l: { shop: string; id: string }) => `l:${l.shop}/${l.id}`;

export function resolveRef(ref: string, partners: Listings): GiftRef | null {
  const [kind, rest] = [ref.slice(0, 1), ref.slice(2)];
  if (kind === 'g') {
    const g = giftIdeas.find((x) => x.id === rest);
    return g ? { ref, name: g.name, detail: g.why, buyable: true, links: g.shops.map((s) => ({ shop: s, item: g.id, href: ideaUrl(g, s, ''), label: merchantById(s)!.action })) } : null;
  }
  if (kind === 'l') {
    const l = partners.listings.find((x) => listingRef(x) === ref);
    const shop = partners.shops.find((s) => s.id === l?.shop);
    return l && shop ? { ref, name: l.name, detail: `${rupeeText(l.price)} from ${shop.name}`, buyable: true, links: [{ shop: l.shop, item: l.id, href: l.url, label: `See it at ${shop.name}` }] } : null;
  }
  const g = giftById(ref);
  if (!g) return null;
  const p = g.kind === 'product' ? products.find((x) => x.id === g.slug) : undefined;
  return {
    ref, name: g.name, href: g.href, buyable: !!p,
    detail: p ? `${p.price}${p.badge === 'Pre-Order' ? ', pre-order' : ''}` : 'A concept, not on sale yet',
    links: p ? [{ shop: p.brand, item: p.id, href: shopUrl(p.url, `wishlist-${p.id}`), label: merchantById(p.brand)!.action }] : [],
  };
}

export const allRefs = (partners: Listings): GiftRef[] =>
  [...gifts.map((g) => g.id), ...partners.listings.map(listingRef), ...giftIdeas.map((g) => `g:${g.id}`)]
    .map((r) => resolveRef(r, partners)).filter((r): r is GiftRef => !!r);
