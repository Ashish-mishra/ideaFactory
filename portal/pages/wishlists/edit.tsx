import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Seo from '@/components/Seo';
import ShareButtons from '@/components/ShareButtons';
import WishlistAdder from '@/components/WishlistAdder';
import WishlistDetails from '@/components/WishlistDetails';
import { resolveRef } from '@/lib/giftRefs';
import { useListings } from '@/lib/listings';
import { INTEREST_API, SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';
import { editPath, forgetList, hostOf, publicUrl, rememberList, wishlistAction, WishlistError, type MyWishlist, type WishItem } from '@/lib/wishlists';

export default function EditWishlistPage() {
  const partners = useListings();
  const { say } = useStore();
  const [access, setAccess] = useState<{ id: string; key: string } | null>(null);
  const [list, setList] = useState<MyWishlist | null>(null);
  const [details, setDetails] = useState({ title: '', occasion: '', date: '', note: '' });
  const [state, setState] = useState<'loading' | 'ready' | 'bad' | 'deleted'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [showing, setShowing] = useState<boolean | null>(null); // the tick, while it is being saved

  const show = useCallback((l: MyWishlist, key: string) => { setList(l); rememberList({ id: l.id, key, title: l.title }); }, []);
  const open = useCallback(async () => {
    const [id, key] = window.location.hash.slice(1).split('.');
    setError('');
    if (!id || !key || !INTEREST_API) return setState('bad');
    setAccess({ id, key });
    setState('loading');
    try {
      const l = await wishlistAction<MyWishlist>({ action: 'open', id, key });
      show(l, key);
      setDetails({ title: l.title, occasion: l.occasion, date: l.date, note: l.note });
      setState('ready');
    } catch (e) {
      const s = (e as WishlistError).status;
      if (s === 404) forgetList(id);
      if (s === 404 || s === 403) setState('bad'); else setError((e as Error).message);
    }
  }, [show]);
  useEffect(() => {
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [open]);

  async function save(patch: Partial<MyWishlist>, done: string): Promise<boolean> {
    if (!list || !access || busy) return false;
    setBusy(true);
    setError('');
    try {
      show(await wishlistAction<MyWishlist>({ ...list, ...patch, action: 'save', key: access.key }), access.key);
      say(done);
      return true;
    } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  }
  async function remove() {
    if (!access) return;
    setBusy(true);
    try { await wishlistAction({ action: 'delete', ...access }); forgetList(access.id); setState('deleted'); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  async function copyPrivate() {
    try { await navigator.clipboard.writeText(`${SITE_URL}${editPath(access!)}`); say('Private link copied'); } catch { say("Couldn't copy. Bookmark this page instead."); }
  }
  const add = (i: WishItem) => save({ items: [...list!.items, i] }, 'Added');
  const unsaved = list && (['title', 'occasion', 'date', 'note'] as const).some((k) => details[k] !== list[k]);

  return (
    <>
      <Seo title="Edit your wishlist | UniqueIdeas.in" description="Edit a wishlist with your private link." path="/wishlists/edit/" noindex />
      <div className="wrap min-h-[60vh] pt-10">
        {state === 'loading' && <><h1 className="h-page">Your wishlist</h1>{!error && <p role="status" className="mt-4 text-lg">Opening it</p>}</>}
        {state === 'bad' && <><h1 className="h-page">We can&apos;t open this wishlist</h1><p className="mt-4 max-w-2xl text-lg">The private link may be incomplete, or the list may have been deleted. Check that you copied the whole link.</p><Link href="/wishlists/" className="btn btn-ink mt-6">Your wishlists</Link></>}
        {state === 'deleted' && <><h1 className="h-page">Wishlist deleted</h1><p className="mt-4 text-lg">The link you shared no longer works.</p><Link href="/wishlists/" className="btn btn-ink mt-6">Make another</Link></>}
        {state === 'loading' && error && <><p role="alert" className="mt-4 font-semibold text-rani-deep">{error}</p><button type="button" onClick={open} className="btn btn-line mt-4">Try again</button></>}
        {state === 'ready' && list && access && (
          <>
            <h1 className="h-page [overflow-wrap:anywhere]">{list.title}</h1>
            <div className="mt-7 grid gap-6 lg:grid-cols-2">
              <div className="rounded-art bg-marigold p-6">
                <h2 className="text-2xl">Share it</h2>
                <p className="mt-2 [overflow-wrap:anywhere]">{publicUrl(list.id)}</p>
                <ShareButtons text={`Here's my wishlist, ${list.title}:`} url={publicUrl(list.id)} />
                <p><Link href={`/wishlist/?id=${list.id}`} className="link">See what friends see</Link></p>
              </div>
              <div className="rounded-art bg-wash p-6">
                <h2 className="text-2xl">Keep your private link</h2>
                <p className="mt-2">It&apos;s the only way to edit this list from another phone or browser. We can&apos;t recover it. Anyone who has it can change or delete the list, so don&apos;t share it.</p>
                <button type="button" onClick={copyPrivate} className="link mt-2 py-2">Copy private link</button>
              </div>
            </div>
            {error && <p role="alert" className="mt-6 font-semibold text-rani-deep">{error}</p>}

            <section className="mt-14">
              <h2 className="h-section">Gifts on the list</h2>
              {list.items.length ? (
                <ul className="mt-4 border-t border-line">
                  {list.items.map((i) => {
                    const g = i.ref ? resolveRef(i.ref, partners) : null;
                    return (
                      <li key={i.id} className="flex items-start justify-between gap-6 border-b border-line py-4">
                        <div className="[overflow-wrap:anywhere]">
                          <h3 className="text-xl">{g?.name ?? i.name}</h3>
                          <p className="text-ink-soft">{[g?.detail, i.price && `About ₹${i.price.toLocaleString('en-IN')}`, i.url && hostOf(i.url), i.note].filter(Boolean).join('. ')}</p>
                          {list.showTaken && list.taken?.includes(i.id!) && <p className="font-semibold text-leaf">Someone is getting this</p>}
                        </div>
                        <button type="button" disabled={busy} onClick={() => save({ items: list.items.filter((x) => x.id !== i.id) }, 'Removed')} className="link shrink-0 py-1">Remove<span className="sr-only"> {g?.name ?? i.name}</span></button>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="mt-3 text-lg text-ink-soft">Nothing on it yet. Add the first gift below.</p>}
              <div className="mt-8"><WishlistAdder items={list.items} partners={partners} busy={busy} onAdd={add} /></div>
            </section>

            <section className="mt-16 max-w-2xl">
              <h2 className="h-section">Details</h2>
              <form onSubmit={(e) => { e.preventDefault(); save(details, 'Details saved'); }} className="mt-5 space-y-4">
                <WishlistDetails value={details} onChange={setDetails} />
                <button type="submit" disabled={busy || !unsaved} className="btn btn-ink disabled:opacity-60">{unsaved ? 'Save details' : 'Details are saved'}</button>
              </form>
              <label className="mt-8 flex items-start gap-2.5">
                <input type="checkbox" checked={showing ?? list.showTaken} disabled={busy} onChange={(e) => { const on = e.target.checked; setShowing(on); save({ showTaken: on }, on ? 'Taken gifts are shown' : 'Taken gifts are hidden').then(() => setShowing(null)); }} className="mt-1.5 size-4 accent-rani" />
                <span>Show me which gifts friends are getting<span className="block text-sm text-ink-soft">Leave this off to keep the surprise. Friends always see what&apos;s taken.</span></span>
              </label>
              <p className="mt-10">
                {sure ? <><button type="button" autoFocus disabled={busy} onClick={remove} className="link py-2 font-semibold text-rani-deep">Delete this wishlist for good</button> <button type="button" onClick={() => setSure(false)} className="link ml-5 py-2">Keep it</button></>
                  : <button type="button" onClick={() => setSure(true)} className="link py-2">Delete this wishlist</button>}
              </p>
            </section>
          </>
        )}
      </div>
    </>
  );
}
