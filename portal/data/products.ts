export type Brand = 'createmygift' | 'boxtales';

export interface Product {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  /** Width / height of the photo, so the product page shows it uncropped. */
  imageRatio: string;
  price: string;
  originalPrice?: string;
  categories: string[];
  /** Occasion page slugs this product genuinely suits. */
  occasions: string[];
  /** Interests it matches (ids from lib/intent.ts). */
  likes: string[];
  /** Short facts for the product page. Only list what the shop page confirms. */
  facts: { label: string; value: string }[];
  brand: Brand;
  url: string;
  badge?: string;
}

export const products: Product[] = [
  {
    id: 'musical-photo-fridge-magnet',
    title: 'Musical Photo Fridge Magnet',
    tagline: 'Your photo, your song — a keepsake that plays.',
    description:
      'A personalized magnetic keepsake with a built-in speaker that plays your chosen song. Add your photo, a heartfelt message, and a Spotify QR code so anyone can scan and stream the memory.',
    image: '/images/musical-fridge-magnet.webp',
    imageRatio: '1 / 1',
    price: '₹899',
    originalPrice: '₹1,199',
    categories: ['personalized', 'trending', 'under-1000'],
    occasions: ['unique-gifts-for-him', 'unique-gifts-for-her', 'unique-gifts-for-wife', 'unique-gifts-for-girlfriend', 'unique-gifts-for-parents', 'unique-gifts-for-grandparents', 'unique-gifts-for-teacher', 'unique-gifts-for-birthday', 'unique-anniversary-gifts', 'unique-wedding-gifts', 'unique-diwali-gifts', 'unique-rakhi-gifts', 'personalized-gifts'],
    likes: ['music', 'home'],
    facts: [
      { label: 'You add', value: 'A photo, a song and a short message' },
      { label: 'Size', value: '8 × 8 cm, UV printed' },
      { label: 'Plays from', value: 'A built-in speaker with a play button. About 2 hours per USB-C charge' },
      { label: 'Also includes', value: 'A Spotify QR code anyone can scan' },
      { label: 'Change the song', value: 'Plug it into a computer and replace the audio file' },
      { label: 'Delivery', value: 'Free. 3 to 5 days in Delhi NCR, 5 to 7 days across India' },
    ],
    brand: 'createmygift',
    url: 'https://createmygift.in/musical-photo-fridge-magnet/',
    badge: 'Bestseller',
  },
  {
    id: 'boxtales-kids',
    title: 'BoxTales Kids — The Kahaani Box',
    tagline: 'Screen-free stories that spark imagination and build cultural roots.',
    description:
      'Place a 3D figurine on the magical cube and watch Panchatantra tales come alive with rich audio and LED animations. No screens, no Wi-Fi — just pure storytelling magic for ages 3–8.',
    image: '/images/boxtales-kids.webp',
    imageRatio: '1200 / 600',
    price: '₹3,499',
    originalPrice: '₹4,999',
    categories: ['for-kids', 'premium', 'pre-order'],
    occasions: ['unique-gifts-for-kids', 'unique-gifts-for-birthday', 'unique-diwali-gifts', 'unique-rakhi-gifts'],
    likes: ['learning', 'books'],
    facts: [
      { label: 'Ages', value: '3 to 8' },
      { label: 'In the box', value: 'The cube, 10 Panchatantra story figurines and a USB-C charging cable' },
      { label: 'How it starts', value: 'Place a figurine on top. Stories play without Wi-Fi' },
      { label: 'Family voices', value: 'Grandparents can record stories in their own voice' },
      { label: 'At bedtime', value: 'A built-in amber night light' },
      { label: 'Delivery', value: 'Free across India' },
    ],
    brand: 'boxtales',
    url: 'https://boxtales.in/products/kids',
    badge: 'Pre-Order',
  },
];

export const brandConfig: Record<Brand, { label: string; color: string; bg: string; textColor: string; siteUrl: string; contactUrl: string; about: string }> = {
  createmygift: {
    label: 'CreateMyGift',
    color: '#f2b90d',
    bg: '#fffbeb',
    textColor: '#78520a',
    siteUrl: 'https://createmygift.in',
    contactUrl: 'https://createmygift.in/contact/',
    about: 'Personalised keepsakes, designed and shipped from Greater Noida.',
  },
  boxtales: {
    label: 'BoxTales',
    color: '#e8622a',
    bg: '#fff5f0',
    textColor: '#7a2e0e',
    siteUrl: 'https://boxtales.in',
    contactUrl: 'https://boxtales.in/contact/',
    about: 'Screen-free story boxes and gifts you can hear.',
  },
};
