/**
 * Lightweight list of occasion pages for menus and filters.
 * Full editorial content lives in occasionPages.ts, which is only loaded at build time.
 */
export interface OccasionTag {
  slug: string;
  label: string;
  group: 'person' | 'occasion' | 'style';
  /** How the option reads in the finder sentence. */
  phrase: string;
}

export const occasionTags: OccasionTag[] = [
  { slug: 'unique-gifts-for-him', label: 'For him', group: 'person', phrase: 'him' },
  { slug: 'unique-gifts-for-her', label: 'For her', group: 'person', phrase: 'her' },
  { slug: 'unique-gifts-for-wife', label: 'Wife', group: 'person', phrase: 'my wife' },
  { slug: 'unique-gifts-for-girlfriend', label: 'Girlfriend', group: 'person', phrase: 'my girlfriend' },
  { slug: 'unique-gifts-for-parents', label: 'Parents', group: 'person', phrase: 'my parents' },
  { slug: 'unique-gifts-for-grandparents', label: 'Grandparents', group: 'person', phrase: 'my grandparents' },
  { slug: 'unique-gifts-for-kids', label: 'Kids', group: 'person', phrase: 'a child' },
  { slug: 'unique-gifts-for-newborn-baby', label: 'Newborns', group: 'person', phrase: 'a newborn' },
  { slug: 'unique-gifts-for-teacher', label: 'Teachers', group: 'person', phrase: 'a teacher' },
  { slug: 'unique-gifts-for-birthday', label: 'Birthday', group: 'occasion', phrase: 'a birthday' },
  { slug: 'unique-anniversary-gifts', label: 'Anniversary', group: 'occasion', phrase: 'an anniversary' },
  { slug: 'unique-wedding-gifts', label: 'Wedding', group: 'occasion', phrase: 'a wedding' },
  { slug: 'unique-diwali-gifts', label: 'Diwali', group: 'occasion', phrase: 'Diwali' },
  { slug: 'unique-rakhi-gifts', label: 'Rakhi', group: 'occasion', phrase: 'Rakhi' },
  { slug: 'personalized-gifts', label: 'Personalised', group: 'style', phrase: 'something personalised' },
  { slug: 'unique-gifts-under-500', label: 'Under ₹500', group: 'style', phrase: 'under ₹500' },
];

export const people = occasionTags.filter((t) => t.group === 'person');
export const events = occasionTags.filter((t) => t.group === 'occasion');
export const styles = occasionTags.filter((t) => t.group === 'style');
export const tagBySlug = (slug: string) => occasionTags.find((t) => t.slug === slug);

export interface CalendarEvent {
  name: string;
  date: string; // YYYY-MM-DD
  slug: string; // occasion page to send people to
}

/** Gifting dates. Festival dates follow the lunar calendar, so add each new year by hand. */
export const calendar: CalendarEvent[] = [
  { name: "Valentine's Day", date: '2027-02-14', slug: 'unique-gifts-for-girlfriend' },
  { name: "Women's Day", date: '2027-03-08', slug: 'unique-gifts-for-her' },
  { name: "Mother's Day", date: '2027-05-09', slug: 'unique-gifts-for-parents' },
  { name: "Father's Day", date: '2027-06-20', slug: 'unique-gifts-for-parents' },
  { name: 'Raksha Bandhan', date: '2027-08-17', slug: 'unique-rakhi-gifts' },
  { name: "Teachers' Day", date: '2027-09-05', slug: 'unique-gifts-for-teacher' },
  { name: 'Diwali', date: '2027-10-29', slug: 'unique-diwali-gifts' },
  { name: "Children's Day", date: '2027-11-14', slug: 'unique-gifts-for-kids' },
  { name: "Valentine's Day", date: '2028-02-14', slug: 'unique-gifts-for-girlfriend' },
  { name: "Women's Day", date: '2028-03-08', slug: 'unique-gifts-for-her' },
];

export function upcoming(now: Date, count: number): (CalendarEvent & { days: number })[] {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return calendar
    .map((e) => ({ ...e, days: Math.round((Date.parse(e.date) - today) / 86400000) }))
    .filter((e) => e.days >= 0)
    .slice(0, count);
}
