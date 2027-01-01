import type { Product } from '@/data/products';
import { brandConfig } from '@/data/products';
import { SITE_URL } from '@/lib/site';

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
