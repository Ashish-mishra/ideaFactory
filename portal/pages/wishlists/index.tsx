import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import TextPage from '@/components/TextPage';
import Faq from '@/components/Faq';
import WishlistDetails from '@/components/WishlistDetails';
import { resolveRef } from '@/lib/giftRefs';
import { useListings } from '@/lib/listings';
import { faqSchema } from '@/lib/schema';
import { INTEREST_API } from '@/lib/site';
import { useStore } from '@/lib/store';
import { editPath, MAX_ITEMS, myLists, rememberList, wishlistAction, type ListKey, type MyWishlist } from '@/lib/wishlists';

const faq = [
  { q: 'Do I need an account to make a wishlist?', a: 'No. You get two links: one to share, and a private one for editing. Keep the private link, because we can\'t recover it for you.' },
  { q: 'Can I add gifts from any shop?', a: 'Yes. Save gifts from this site, or paste a link from any other shop, such as Amazon, Flipkart or Myntra. You can also add something that isn\'t for sale, such as a day out.' },
  { q: 'How do friends avoid buying the same gift?', a: 'They press "I\'m getting this" on your wishlist, and everyone else sees that the gift is taken. We don\'t ask for their name.' },
  { q: 'Will I see what has been taken?', a: 'Not unless you ask to. By default we hide it from your editing page to keep the surprise. You can change that in the settings of each list.' },
  { q: 'Who can see my wishlist?', a: 'Anyone who has the link. We ask search engines not to list wishlists. You can delete a list at any time, and lists are deleted about 400 days after the last change.' },
];

export default function WishlistsPage() {
  const router = useRouter();
  const partners = useListings();
  const { ready, saved } = useStore();
  const [lists, setLists] = useState<ListKey[]>([]);
  const [d, setD] = useState({ title: '', occasion: '', date: '', note: '' });
  const [useSaved, setUseSaved] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setLists(myLists()), []);
  const items = saved.map((r) => resolveRef(r, partners)).filter((g) => !!g).slice(0, MAX_ITEMS).map((g) => ({ ref: g!.ref, name: g!.name }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const l = await wishlistAction<MyWishlist & { key: string }>({ action: 'create', ...d, items: useSaved ? items : [] });
      rememberList({ id: l.id, key: l.key, title: l.title });
      router.push(editPath(l));
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <TextPage title="Make a gift wishlist" heading="Make a wishlist and share it" path="/wishlists/" schema={[faqSchema(faq)]}
      description="Make a free gift wishlist for a birthday, wedding or festival. Add gifts from any shop, share one link, and friends can mark what they're getting.">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <p className="text-lg">Add gifts from this site or any other shop, then send one link to friends and family. They mark what they&apos;re getting, so nobody buys the same thing twice.</p>
          {lists.length > 0 && (
            <section className="mt-10">
              <h2 className="h-section">Your wishlists</h2>
              <p className="mt-1 text-ink-soft">The ones you edit in this browser.</p>
              <ul className="mt-4 border-t border-line">
                {lists.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-line py-3">
                    <span className="font-semibold [overflow-wrap:anywhere]">{l.title}</span>
                    <span className="flex gap-5"><Link href={editPath(l)} className="link py-1">Edit<span className="sr-only"> {l.title}</span></Link><Link href={`/wishlist/?id=${l.id}`} className="link py-1">View<span className="sr-only"> {l.title}</span></Link></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {INTEREST_API ? (
          <form onSubmit={submit} className="space-y-4 rounded-art bg-wash p-6 sm:p-8">
            <h2 className="text-3xl">New wishlist</h2>
            <WishlistDetails value={d} onChange={setD} />
            {ready && items.length > 0 && (
              <label className="flex items-center gap-2.5"><input type="checkbox" checked={useSaved} onChange={(e) => setUseSaved(e.target.checked)} className="size-4 accent-rani" />Start with my saved gifts ({items.length})</label>
            )}
            {error && <p role="alert" className="font-semibold text-rani-deep">{error}</p>}
            <button type="submit" disabled={busy} className="btn btn-rani">{busy ? 'Making it' : 'Make wishlist'}</button>
          </form>
        ) : <p className="rounded-art bg-wash p-6">Wishlists aren&apos;t open yet. You can still <Link href="/saved/" className="link">share your saved gifts</Link>.</p>}
      </div>
      <section className="mt-20"><h2 className="h-section mb-5">Questions</h2><Faq items={faq} /></section>
    </TextPage>
  );
}
