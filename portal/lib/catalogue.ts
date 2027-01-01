import { products, type Brand, type Product } from '@/data/products';
import { ideas, type Idea } from '@/data/ideas';
import { tagBySlug } from '@/lib/occasions';

/** One shape for everything a visitor can browse: products on sale and concepts to vote on. */
export interface GiftItem {
  id: string; // stable key for saved items, e.g. "p:slug" or "i:slug"
  kind: 'product' | 'idea';
  slug: string;
  name: string;
  tagline: string;
  href: string;
  brand: Brand;
  occasions: string[];
  price?: string;
  image?: string;
  badge?: string;
  searchText: string;
}

const labels = (slugs: string[]) => slugs.map((s) => tagBySlug(s)?.label ?? '').join(' ');

const fromProduct = (p: Product): GiftItem => ({
  id: `p:${p.id}`, kind: 'product', slug: p.id, name: p.title, tagline: p.tagline,
  href: `/gifts/${p.id}/`, brand: p.brand, occasions: p.occasions, price: p.price, image: p.image, badge: p.badge,
  searchText: [p.title, p.tagline, p.description, p.categories.join(' '), labels(p.occasions)].join(' ').toLowerCase(),
});

const fromIdea = (i: Idea): GiftItem => ({
  id: `i:${i.slug}`, kind: 'idea', slug: i.slug, name: i.name, tagline: i.tagline,
  href: `/ideas/${i.slug}/`, brand: i.brand, occasions: i.occasions,
  searchText: [i.name, i.tagline, i.description, i.forWho, labels(i.occasions)].join(' ').toLowerCase(),
});

export const gifts: GiftItem[] = [...products.map(fromProduct), ...ideas.map(fromIdea)];
export const giftById = (id: string) => gifts.find((g) => g.id === id);
export const voteKey = (slug: string) => `gift-${slug}`;

const STOP = new Set(['a', 'an', 'and', 'for', 'gift', 'gifts', 'idea', 'ideas', 'in', 'my', 'of', 'the', 'to', 'unique', 'with']);

/** Every meaningful word must match; matches in the name rank first. */
export function searchGifts(query: string, pool: GiftItem[] = gifts): GiftItem[] {
  const words = query.toLowerCase().replace(/[^\p{L}\p{N}₹ ]/gu, ' ').split(/\s+/).filter((w) => w && !STOP.has(w));
  if (!words.length) return pool;
  // "birthdays" should find "birthday"
  const stem = (w: string) => (w.length > 3 ? w.replace(/s$/, '') : w);
  return pool
    .filter((g) => words.every((w) => g.searchText.includes(stem(w))))
    .map((g) => ({ g, hits: words.filter((w) => g.name.toLowerCase().includes(stem(w))).length }))
    .sort((a, b) => b.hits - a.hits)
    .map((x) => x.g);
}

/** Gifts sharing the most occasions with this one. */
export function relatedGifts(item: GiftItem, count: number): GiftItem[] {
  return gifts
    .filter((g) => g.id !== item.id)
    .map((g) => ({ g, n: g.occasions.filter((o) => item.occasions.includes(o)).length }))
    .sort((a, b) => b.n - a.n)
    .slice(0, count)
    .map((x) => x.g);
}
