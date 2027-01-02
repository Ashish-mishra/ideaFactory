import type { Product } from '@/data/products';
import { brandConfig } from '@/data/products';
import { SITE_URL } from '@/lib/site';

export const organizationSchema = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'UniqueIdeas.in',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/favicon-192.png`,
  description: 'A gift discovery site for India, run by the team behind CreateMyGift and BoxTales.',
  subOrganization: Object.values(brandConfig).map((b) => ({ '@type': 'Organization', name: b.label, url: b.siteUrl })),
};

export const articleSchema = (a: { title: string; description: string; path: string; updated: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: a.title,
  description: a.description,
  mainEntityOfPage: `${SITE_URL}${a.path}`,
  image: `${SITE_URL}/images/og-image.jpg`,
  dateModified: a.updated,
  inLanguage: 'en-IN',
  author: organizationSchema,
  publisher: organizationSchema,
});

export const absolute = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path}`);

export const productSchema = (p: Product) => ({
  '@type': 'Product',
  name: p.title,
  description: p.description,
  image: absolute(p.image),
  brand: { '@type': 'Brand', name: brandConfig[p.brand].label },
  offers: {
    '@type': 'Offer',
    priceCurrency: 'INR',
    price: p.price.replace(/[₹,]/g, ''),
    availability: `https://schema.org/${p.badge === 'Pre-Order' ? 'PreOrder' : 'InStock'}`,
    url: p.url,
  },
});

export const faqSchema = (faq: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const breadcrumbSchema = (trail: { label: string; href: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ label: 'Home', href: '/' }, ...trail].map((t, i) => ({
    '@type': 'ListItem', position: i + 1, name: t.label, item: absolute(t.href),
  })),
});
