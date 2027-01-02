/**
 * Sitemap generator for uniqueideas.in
 * Run at build time via `npm run sitemap`.
 * Occasion pages are derived automatically from occasionPages.ts — add slugs there, not here.
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { occasionPages } from '../lib/occasionPages';
import { products } from '../data/products';
import { ideas } from '../data/ideas';
import { giftIdeas } from '../data/giftIdeas';
import { merchantById } from '../data/merchants';
import { answers } from '../lib/answers';
import { tagBySlug } from '../lib/occasions';

const BASE_URL = 'https://uniqueideas.in';
// lastmod comes from each page's `updated` field, not the build date.
// Bump when the shared pages or gift data change.
const CATALOGUE_UPDATED = '2027-01-01';
const latestUpdate = [CATALOGUE_UPDATED, ...occasionPages.map((p) => p.updated)].sort().pop()!;

interface SitemapEntry {
  url: string;
  lastmod: string;
  changefreq: string;
  priority: string;
}

// High-priority slugs get weekly cadence + 0.9; rest get monthly + 0.8
const highPrioritySlugs = new Set([
  'unique-gifts-for-birthday',
  'unique-gifts-for-kids',
  'personalized-gifts',
  'unique-diwali-gifts',
]);

const staticPages: SitemapEntry[] = [
  { url: '/', lastmod: latestUpdate, changefreq: 'weekly', priority: '1.0' },
  ...occasionPages.map((p) => ({
    url: `/${p.slug}/`,
    lastmod: p.updated,
    changefreq: highPrioritySlugs.has(p.slug) ? 'weekly' : 'monthly',
    priority: highPrioritySlugs.has(p.slug) ? '0.9' : '0.8',
  })),
  ...['/find/', '/gifts/', '/ideas/', '/occasions/', ...products.map((p) => `/gifts/${p.id}/`)].map((url) => ({
    url, lastmod: CATALOGUE_UPDATED, changefreq: 'weekly', priority: '0.9',
  })),
  ...ideas.map((i) => ({ url: `/ideas/${i.slug}/`, lastmod: CATALOGUE_UPDATED, changefreq: 'monthly', priority: '0.6' })),
  ...['/popular/', '/wishlists/', '/about/', '/shops/', '/partners/', '/help/', '/privacy/', '/terms/'].map((url) => ({
    url, lastmod: CATALOGUE_UPDATED, changefreq: 'yearly', priority: '0.3',
  })),
];

function buildSitemap(entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      (e) => `
  <url>
    <loc>${BASE_URL}${e.url}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

const outDir = join(process.cwd(), 'public');
mkdirSync(outDir, { recursive: true });

const sitemap = buildSitemap(staticPages);
writeFileSync(join(outDir, 'sitemap.xml'), sitemap);

console.log(`✅ Sitemap written with ${staticPages.length} URLs`);

// Catch data slips at build time rather than on the live site.
for (const p of occasionPages) if (!answers[p.slug]) throw new Error(`No quick answer for ${p.slug}`);
for (const g of giftIdeas) {
  for (const s of g.shops) if (!merchantById(s)?.search) throw new Error(`${g.id}: unknown shop "${s}"`);
  for (const t of [...g.people, ...g.occasions]) if (!tagBySlug(t)) throw new Error(`${g.id}: unknown tag "${t}"`);
}

/* ---------- Plain files for AI assistants and other software ---------- */

const labels = (slugs: string[]) => slugs.map((s) => tagBySlug(s)?.label ?? s);

const llms = `# UniqueIdeas.in

> A gift discovery site for India. Visitors describe the person, occasion, budget and interests, and get matching gift ideas with links to shops that sell them. Run by the team behind CreateMyGift and BoxTales.

Prices are in Indian rupees. Content last updated ${latestUpdate}. We run CreateMyGift and BoxTales; other shops we link to are independent. How we choose: ${BASE_URL}/shops/

## Gift finder

- [Find a gift](${BASE_URL}/find/): accepts a brief in the URL, for example ${BASE_URL}/find/?for=unique-gifts-for-parents&occasion=unique-diwali-gifts&budget=1000
- [Popular gifts](${BASE_URL}/popular/): ranked by what shoppers pressed or wished for in the last 30 days, by occasion, person and type
- [Make a gift wishlist](${BASE_URL}/wishlists/): free, no account, takes links from any shop, and friends can mark what they are getting
- [All data as JSON](${BASE_URL}/gifts.json): products, gift ideas and concepts

## Gifts to order now

${products.map((p) => `- [${p.title}](${BASE_URL}/gifts/${p.id}/): ${p.price}${p.badge === 'Pre-Order' ? ' (pre-order)' : ''}. ${p.description}`).join('\n')}

## Gift guides

${occasionPages.map((p) => `### [${p.h1}](${BASE_URL}/${p.slug}/)\n\n${answers[p.slug].question} ${answers[p.slug].answer}`).join('\n\n')}

## Concepts open for votes (not on sale)

${ideas.map((i) => `- [${i.name}](${BASE_URL}/ideas/${i.slug}/): ${i.tagline}`).join('\n')}
`;
writeFileSync(join(outDir, 'llms.txt'), llms);

const feed = {
  site: BASE_URL,
  updated: latestUpdate,
  currency: 'INR',
  products: products.map((p) => ({
    name: p.title, url: `${BASE_URL}/gifts/${p.id}/`, buyUrl: p.url, price: Number(p.price.replace(/[₹,]/g, '')),
    availability: p.badge === 'Pre-Order' ? 'preorder' : 'in stock', description: p.description, suits: labels(p.occasions),
    facts: Object.fromEntries(p.facts.map((f) => [f.label, f.value])),
  })),
  giftIdeas: giftIdeas.map((g) => ({
    name: g.name, why: g.why, suits: labels([...g.people, ...g.occasions]), interests: g.likes, soldAt: g.shops.map((s) => merchantById(s)!.name),
  })),
  concepts: ideas.map((i) => ({ name: i.name, url: `${BASE_URL}/ideas/${i.slug}/`, description: i.description, onSale: false })),
};
writeFileSync(join(outDir, 'gifts.json'), JSON.stringify(feed, null, 1));
console.log('✅ llms.txt and gifts.json written');
