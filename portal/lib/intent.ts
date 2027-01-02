import { products, type Product } from '@/data/products';
import { giftIdeas, type GiftIdea } from '@/data/giftIdeas';
import { merchantById } from '@/data/merchants';
import { tagBySlug } from '@/lib/occasions';
import { INTEREST_API } from '@/lib/site';

/** What a visitor has told us they need. Empty string means "not said". */
export interface Brief {
  for: string;
  occasion: string;
  budget: string; // most they want to spend, in rupees
  when: string; // '' | 'week'
  likes: string[];
}
export const emptyBrief: Brief = { for: '', occasion: '', budget: '', when: '', likes: [] };

export const budgets: [string, string][] = [
  ['500', 'under ₹500'], ['1000', 'under ₹1,000'], ['1500', 'under ₹1,500'], ['2000', 'under ₹2,000'], ['3000', 'under ₹3,000'], ['5000', 'under ₹5,000'], ['10000', 'under ₹10,000'],
];
export const budgetLabel = (b: string) => budgets.find(([v]) => v === b)?.[1] ?? '';

export const interests: [string, string][] = [
  ['art', 'Art and craft'], ['books', 'Books'], ['cooking', 'Cooking'], ['fashion', 'Fashion'], ['fitness', 'Fitness'], ['home', 'Home'],
  ['learning', 'Learning and play'], ['music', 'Music'], ['plants', 'Plants'], ['spiritual', 'Prayer and ritual'], ['tech', 'Gadgets'], ['travel', 'Travel'],
];
export const interestLabel = (id: string) => interests.find(([v]) => v === id)?.[1].toLowerCase() ?? '';

export function parseBrief(q: Record<string, string | string[] | undefined>): Brief {
  const s = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : '');
  return {
    for: tagBySlug(s('for'))?.group === 'person' ? s('for') : '',
    occasion: tagBySlug(s('occasion'))?.group === 'occasion' ? s('occasion') : '',
    budget: budgetLabel(s('budget')) ? s('budget') : '',
    when: s('when') === 'week' ? 'week' : '',
    likes: s('likes').split(',').filter((l) => interestLabel(l)),
  };
}
export function briefQuery(b: Brief): Record<string, string> {
  return Object.fromEntries(Object.entries({ ...b, likes: b.likes.join(',') }).filter(([, v]) => v)) as Record<string, string>;
}
export const briefIsEmpty = (b: Brief) => Object.keys(briefQuery(b)).length === 0;

/** "a gift for my parents, for Diwali, under ₹1,000" */
export function describeBrief(b: Brief): string {
  return ['a gift' + (b.for ? ` for ${tagBySlug(b.for)?.phrase}` : ''), b.occasion && `for ${tagBySlug(b.occasion)?.phrase}`, budgetLabel(b.budget), b.when && 'needed within a week']
    .filter(Boolean).join(', ') + (b.likes.length ? `. They like ${b.likes.map(interestLabel).join(', ')}` : '');
}

const rupees = (p: Product) => Number(p.price.replace(/[₹,]/g, ''));

export function reason(b: Brief, likes: string[]): string {
  const who = tagBySlug(b.for);
  const event = tagBySlug(b.occasion);
  const shared = b.likes.filter((l) => likes.includes(l)).map(interestLabel);
  const parts = [
    who && `suits ${who.phrase.replace(/^my /, 'your ')}`,
    event && `works for ${event.phrase}`,
    shared.length && `matches ${shared.join(' and ')}`,
  ].filter(Boolean).join(', ');
  return parts ? parts[0].toUpperCase() + parts.slice(1) : '';
}

export interface Routed<T> { item: T; reason: string }

/** Our own products that fit. Person, occasion and budget are firm; pre-orders drop out when time is short. */
export function matchProducts(b: Brief): Routed<Product>[] {
  return products
    .filter((p) => (!b.for || p.occasions.includes(b.for)) && (!b.occasion || p.occasions.includes(b.occasion))
      && (!b.budget || rupees(p) <= Number(b.budget)) && !(b.when && p.badge === 'Pre-Order'))
    .map((item) => ({ item, reason: reason(b, item.likes) }));
}

/** Gift types sold elsewhere. Interests affect the order but never hide a result. */
export function matchIdeas(b: Brief): Routed<GiftIdea>[] {
  return giftIdeas
    .filter((g) => (!b.for || g.people.includes(b.for))
      && (!b.occasion || !g.occasions.length || g.occasions.includes(b.occasion))
      && (!b.budget || g.from <= Number(b.budget)) && !(b.when && g.slow))
    .map((item, i) => {
      const likes = b.likes.filter((l) => item.likes.includes(l)).length;
      // with a bigger budget, lead with gifts that make use of it
      const fit = b.budget ? Math.min(1, item.from / Number(b.budget)) : 0;
      return { item, i, score: likes * 10 + fit, reason: reason(b, item.likes) };
    })
    .sort((x, y) => y.score - x.score || x.i - y.i);
}

/** Link to a shop's results, narrowed by the budget where the shop's search understands it. */
export function ideaUrl(idea: GiftIdea, shopId: string, budget: string): string {
  const shop = merchantById(shopId)!;
  const priced = budget && (shopId === 'amazon' || shopId === 'flipkart');
  return shop.search!(priced ? `${idea.query} under ${budget}` : idea.query);
}

/* ---------- Anonymous demand counts ---------- */

type DemandEvent =
  | { type: 'brief'; for: string; occasion: string; budget: string; when: string; likes: string[]; matches: number }
  | { type: 'search'; q: string; matches: number }
  | { type: 'click'; shop: string; item: string; page: string; for: string; occasion: string };

let lastBrief: Brief = emptyBrief;
let lastSent = '';
/** Remembers the current brief so a later click can be counted against it. Lives in memory only. */
export const setCurrentBrief = (b: Brief) => { lastBrief = b; };

function send(e: DemandEvent) {
  if (!INTEREST_API || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  const body = JSON.stringify(e);
  if (e.type !== 'click' && body === lastSent) return;
  lastSent = body;
  // text/plain avoids a CORS preflight and keepalive lets it finish while the page changes
  fetch(`${INTEREST_API}/event`, { method: 'POST', body, keepalive: true }).catch(() => { /* never get in the visitor's way */ });
}

export const trackBrief = (b: Brief, matches: number) => { if (!briefIsEmpty(b)) send({ type: 'brief', ...b, matches }); };
export const trackSearch = (q: string, matches: number) => { if (q.trim().length > 1) send({ type: 'search', q: q.trim(), matches }); };
export const trackClick = (shop: string, item: string) =>
  send({ type: 'click', shop, item, page: location.pathname, for: lastBrief.for, occasion: lastBrief.occasion });
