import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Seo from '@/components/Seo';
import ShopLink from '@/components/ShopLink';
import { resolveRef } from '@/lib/giftRefs';
import { emptyBrief, setCurrentBrief, trackClick } from '@/lib/intent';
import { useListings } from '@/lib/listings';
import { tagBySlug } from '@/lib/occasions';
import { INTEREST_API } from '@/lib/site';
import { editPath, getWishlist, hostOf, isMine, markToken, myLists, setMark, showDate, wishlistAction, WishlistError, type ListKey, type PublicWishlist, type WishItem } from '@/lib/wishlists';

function Report({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  if (done) return <p role="status">Thanks. We&apos;ll look at this list.</p>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="link py-2">Report this list</button>;
  return (
    <form className="max-w-md" onSubmit={async (e) => {
      e.preventDefault();
      try { await wishlistAction({ action: 'report', id, reason }); setDone(true); } catch (err) { setMessage((err as Error).message); }
    }}>
      <label className="block font-semibold">What&apos;s wrong with it?<input autoFocus required minLength={5} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className="field mt-1 text-base font-normal" /></label>
      {message && <p role="alert" className="mt-2 font-semibold text-rani-deep">{message}</p>}
      <button type="submit" className="btn btn-line mt-3">Send report</button>
    </form>
  );
}

/** What friends see. Wishlists are written by visitors, so links show their site and carry no endorsement. */
export default function WishlistPage() {
  const router = useRouter();
  const partners = useListings();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const [list, setList] = useState<PublicWishlist | null>(null);
  const [mine, setMine] = useState<ListKey | undefined>();
  const [peek, setPeek] = useState(false);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!router.isReady) return;
    if (!id || !INTEREST_API) { setMissing(true); return; }
    let on = true;
    setMissing(false);
    setError('');
    setMine(myLists().find((l) => l.id === id));
    getWishlist(id).then((l) => {
      if (!on) return;
      setList(l);
      setCurrentBrief({ ...emptyBrief, occasion: l.occasion });
    }, (e: WishlistError) => { if (on) { if (e.status === 404) setMissing(true); else setError(e.message); } });
    return () => { on = false; };
  }, [router.isReady, id, attempt]);

  async function toggle(item: WishItem, take: boolean) {
    if (!list) return;
    setBusy(item.id!);
    setError('');
    const token = markToken(list.id, item.id!);
    try {
      const r = await wishlistAction<{ taken: string[] }>({ action: take ? 'claim' : 'unclaim', id: list.id, item: item.id, token });
      setMark(list.id, item.id!, take ? token : null);
      setList({ ...list, taken: r.taken });
    } catch (e) {
      const t = (e as WishlistError).taken;
      if (t) setList({ ...list, taken: t });
      setError((e as Error).message);
    }
    setBusy('');
  }

  const hide = !!mine && !peek;
  return (
    <>
      <Seo title="A wishlist for you | UniqueIdeas.in" description="Someone shared their gift wishlist with you. Open it to see what they'd love, and mark what you're getting." path="/wishlist/" noindex />
      <div className="wrap min-h-[60vh] pt-10">
        {missing && <><h1 className="h-page">This wishlist isn&apos;t here</h1><p className="mt-4 max-w-2xl text-lg">It may have been deleted, or the link may be incomplete. Ask whoever sent it for a new one.</p><Link href="/find/" className="btn btn-ink mt-6">Find a gift instead</Link></>}
        {!missing && !list && <><h1 className="h-page">Wishlist</h1>{error ? <><p role="alert" className="mt-4 font-semibold text-rani-deep">{error}</p><button type="button" onClick={() => setAttempt(attempt + 1)} className="btn btn-line mt-4">Try again</button></> : <p role="status" className="mt-4 text-lg">Opening it</p>}</>}
        {!missing && list && (
          <>
            <h1 className="h-page [overflow-wrap:anywhere]">{list.title}</h1>
            {(list.occasion || list.date) && <p className="mt-3 text-lg font-semibold">{[tagBySlug(list.occasion)?.label, showDate(list.date)].filter(Boolean).join(', ')}</p>}
            {list.note && <p className="mt-3 max-w-2xl whitespace-pre-line text-lg [overflow-wrap:anywhere]">{list.note}</p>}
            {mine ? (
              <div className="mt-6 max-w-3xl rounded-art bg-wash p-5">
                <p>This is your list, so we&apos;ve hidden what friends are getting. <Link href={editPath(mine)} className="link">Edit it</Link>{!peek && <> or <button type="button" onClick={() => setPeek(true)} className="link">show what&apos;s taken</button></>}.</p>
              </div>
            ) : list.items.length > 0 && <p className="mt-5 max-w-2xl text-ink-soft">Getting one of these? Mark it so nobody else buys it. We don&apos;t ask who you are.</p>}
            {error && <p role="alert" className="mt-5 font-semibold text-rani-deep">{error}</p>}

            {list.items.length ? (
              <ul className="mt-8 grid gap-5 md:grid-cols-2">
                {list.items.map((i) => {
                  const g = i.ref ? resolveRef(i.ref, partners) : null;
                  const name = g?.name ?? i.name;
                  const taken = !hide && list.taken.includes(i.id!);
                  const byMe = taken && isMine(list.id, i.id!);
                  const canTake = !mine && (!g || g.buyable);
                  return (
                    <li key={i.id} className={`flex flex-col rounded-art p-6 [overflow-wrap:anywhere] ${taken ? 'bg-wash' : 'border-[1.5px] border-line'}`}>
                      <h2 className="text-xl leading-tight">{g?.href ? <Link href={g.href} className="hover:text-rani">{name}</Link> : name}</h2>
                      {g ? <p className="mt-1 text-ink-soft">{g.detail}</p> : i.price && <p className="mt-1 text-ink-soft">About ₹{i.price.toLocaleString('en-IN')}</p>}
                      {i.note && <p className="mt-1">{i.note}</p>}
                      {taken && <p className="mt-3 font-semibold text-leaf">{byMe ? "You're getting this" : 'Someone is getting this'}</p>}
                      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 pt-4">
                        {canTake && !taken && <button type="button" disabled={!!busy} onClick={() => toggle(i, true)} className="btn btn-rani">I&apos;m getting this<span className="sr-only">: {name}</span></button>}
                        {byMe && <button type="button" disabled={!!busy} onClick={() => toggle(i, false)} className="link py-2">Undo<span className="sr-only">: {name}</span></button>}
                        {(!taken || byMe) && g?.links.map((l) => <ShopLink key={l.shop} shop={l.shop} item={l.item} href={l.href} className="link py-2">{l.label}<span className="sr-only"> for {name} (opens in a new tab)</span></ShopLink>)}
                        {(!taken || byMe) && i.url && <a href={i.url} target="_blank" rel="noopener noreferrer nofollow ugc" onClick={() => trackClick('other', 'wishlist-link')} className="link py-2">Open {hostOf(i.url)}<span className="sr-only"> for {name} (opens in a new tab)</span></a>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="mt-8 text-lg text-ink-soft">Nothing on this list yet.</p>}

            <div className="mt-14 flex flex-wrap items-start justify-between gap-6 border-t border-line pt-6 text-sm text-ink-soft">
              <p className="max-w-xl">A visitor made this list, including any links to other sites. We haven&apos;t checked them, so look at the web address before you pay.</p>
              {!mine && <Report id={list.id} />}
            </div>
            {!mine && <p className="mt-10"><Link href="/wishlists/" className="btn btn-line">Make your own wishlist</Link></p>}
          </>
        )}
      </div>
    </>
  );
}
