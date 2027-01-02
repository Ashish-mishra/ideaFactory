/**
 * Every site we send people to. Add a shop here once it is agreed, then name it in giftIdeas.ts.
 * `own`      we run it
 * `partner`  listed by agreement (say so, and set `paid` if money changes hands)
 * `open`     independent site we link to without any agreement
 */
export interface Merchant {
  id: string;
  name: string;
  relation: 'own' | 'partner' | 'open';
  paid: boolean;
  about: string;
  home: string;
  /** Button text, e.g. "Search Amazon". */
  action: string;
  /** Builds a results link for a search phrase. Own shops link to product pages instead. */
  search?: (query: string) => string;
}

/** Amazon Associates tag, e.g. "mytag-21". Once set, Amazon links are labelled and disclosed as paid. */
const AMAZON_TAG = process.env.NEXT_PUBLIC_AMAZON_TAG ?? '';
const q = encodeURIComponent;

export const merchants: Merchant[] = [
  {
    id: 'createmygift', name: 'CreateMyGift', relation: 'own', paid: false, home: 'https://createmygift.in', action: 'Buy at CreateMyGift',
    about: 'Personalised keepsakes, designed and shipped from Greater Noida.',
  },
  {
    id: 'boxtales', name: 'BoxTales', relation: 'own', paid: false, home: 'https://boxtales.in', action: 'Pre-order at BoxTales',
    about: 'Screen-free story boxes for children.',
  },
  {
    id: 'amazon', name: 'Amazon.in', relation: 'open', paid: !!AMAZON_TAG, home: 'https://www.amazon.in', action: 'Search Amazon',
    about: 'A wide range with fast delivery, useful when time is short.',
    search: (s) => `https://www.amazon.in/s?k=${q(s)}${AMAZON_TAG ? `&tag=${q(AMAZON_TAG)}` : ''}`,
  },
  {
    id: 'flipkart', name: 'Flipkart', relation: 'open', paid: false, home: 'https://www.flipkart.com', action: 'Search Flipkart',
    about: 'A wide range across India, good for comparing prices.',
    search: (s) => `https://www.flipkart.com/search?q=${q(s)}`,
  },
  {
    id: 'etsy', name: 'Etsy', relation: 'open', paid: false, home: 'https://www.etsy.com', action: 'Search Etsy',
    about: 'Handmade pieces from independent makers. Check where the seller ships from.',
    search: (s) => `https://www.etsy.com/search?q=${q(s)}`,
  },
  {
    id: 'maps', name: 'Google Maps', relation: 'open', paid: false, home: 'https://www.google.com/maps', action: 'Find one near you',
    about: 'For classes and days out, where the best option depends on your city.',
    search: (s) => `https://www.google.com/maps/search/?api=1&query=${q(s)}`,
  },
];

export const merchantById = (id: string) => merchants.find((m) => m.id === id);
