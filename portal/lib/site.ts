export const SITE_URL = 'https://uniqueideas.in';
export const SITE_NAME = 'UniqueIdeas.in';
export const OG_IMAGE = `${SITE_URL}/images/og-image.jpg`;

export const VOTES_API =
  process.env.NEXT_PUBLIC_VOTES_API || 'https://ngd3e14290.execute-api.ap-south-1.amazonaws.com';
/** InterestApiUrl stack output. The notify-me and suggest-a-gift forms stay hidden until it is set. */
export const INTEREST_API = (process.env.NEXT_PUBLIC_INTEREST_API ?? '').replace(/\/$/, '');
/** Optional public support number, digits with country code (e.g. 91XXXXXXXXXX). Hidden until set. */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');

/** Tags links to our shops so their analytics can attribute the visit. */
export function shopUrl(url: string, content: string): string {
  const u = new URL(url);
  u.searchParams.set('utm_source', 'uniqueideas');
  u.searchParams.set('utm_medium', 'referral');
  u.searchParams.set('utm_content', content);
  return u.toString();
}
