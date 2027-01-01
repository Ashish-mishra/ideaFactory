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
  ...['/gifts/', '/ideas/', '/occasions/', ...products.map((p) => `/gifts/${p.id}/`)].map((url) => ({
    url, lastmod: CATALOGUE_UPDATED, changefreq: 'weekly', priority: '0.9',
  })),
  ...ideas.map((i) => ({ url: `/ideas/${i.slug}/`, lastmod: CATALOGUE_UPDATED, changefreq: 'monthly', priority: '0.6' })),
  ...['/about/', '/help/', '/privacy/', '/terms/'].map((url) => ({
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
