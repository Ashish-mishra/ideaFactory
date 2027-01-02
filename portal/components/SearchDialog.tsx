import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Icon from '@/components/Icon';
import GiftPicture from '@/components/GiftPicture';
import { searchGifts } from '@/lib/catalogue';
import { ideaUrl, trackSearch } from '@/lib/intent';
import { giftIdeas } from '@/data/giftIdeas';
import ShopLink from '@/components/ShopLink';
import { merchantById } from '@/data/merchants';
import { briefQuery, describeBrief } from '@/lib/intent';
import { gotSomething, understand } from '@/lib/understand';
import { occasionTags } from '@/lib/occasions';

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  // the browser reports a close late, by which time search may be open again, so skip the ones we caused
  const closing = useRef(false);
  const router = useRouter();
  const [q, setQ] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { setQ(''); d.showModal(); }
    if (!open && d.open) { closing.current = true; d.close(); }
  }, [open]);

  const typed = q.trim().toLowerCase();
  const found = typed ? searchGifts(q).slice(0, 5) : [];
  const guides = typed ? occasionTags.filter((t) => `${t.label} ${t.phrase}`.toLowerCase().includes(typed)).slice(0, 4) : occasionTags.slice(4, 14);

  // gift types sold elsewhere: "yoga", "coffee", "wallet"
  const elsewhere = typed.length > 2 ? giftIdeas.filter((g) => `${g.name} ${g.query}`.toLowerCase().includes(typed.replace(/s$/, ''))).slice(0, 3) : [];
  // "gift for dad under 1000" is a brief, not a search
  const read = typed.length > 3 ? understand(q) : null;
  const brief = read && gotSomething(read) ? read.brief : null;
  const hits = (brief ? 1 : 0) + found.length + elsewhere.length + guides.length;
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => trackSearch(q, hits), 2000);
    return () => clearTimeout(t);
  }, [open, q, hits]);

  return (
    <dialog ref={ref} onClose={() => { if (closing.current) closing.current = false; else onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label="Search gifts"
      className="mx-auto mt-[8vh] w-[min(40rem,calc(100vw-2rem))] max-w-none rounded-art bg-white p-0 text-ink">
      {open && (
        <div className="max-h-[80vh] overflow-y-auto p-5">
          <form onSubmit={(e) => { e.preventDefault(); onClose(); router.push(`/gifts/${typed ? `?q=${encodeURIComponent(q.trim())}` : ''}`); }} className="flex gap-2">
            <input autoFocus type="search" aria-label="Search gifts" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try: gift for dad under 1000" className="field text-lg" />
            <button type="button" onClick={onClose} aria-label="Close search" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-wash"><Icon name="close" /></button>
          </form>
          {brief && (
            <Link href={`/find/?${new URLSearchParams(briefQuery(brief))}`} onClick={onClose} className="mt-4 block rounded-xl bg-marigold-soft p-4 font-semibold hover:underline">Find {describeBrief(brief)}</Link>
          )}
          {found.length > 0 && (
            <ul className="mt-4">
              {found.map((g) => (
                <li key={g.id}>
                  <Link href={g.href} onClick={onClose} className="flex items-center gap-4 rounded-xl p-2 hover:bg-wash">
                    <span className="h-14 w-18 shrink-0 overflow-hidden rounded-lg"><GiftPicture gift={g} /></span>
                    <span className="min-w-0"><span className="block font-semibold">{g.name}</span><span className="block truncate text-sm text-ink-soft">{g.price ?? 'Concept'}: {g.tagline}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {elsewhere.length > 0 && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="font-semibold">From other shops</p>
              <ul className="mt-1">
                {elsewhere.map((g) => (
                  <li key={g.id} className="flex flex-wrap items-baseline gap-x-4 py-1.5">
                    <span>{g.name}</span>
                    {g.shops.slice(0, 2).map((s) => <ShopLink key={s} shop={s} item={g.id} href={ideaUrl(g, s, '')} className="link text-sm">{merchantById(s)!.action}</ShopLink>)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {typed && !brief && !found.length && !elsewhere.length && <p className="mt-5 text-ink-soft">No gifts match &ldquo;{q.trim()}&rdquo;. Try a person, an occasion, or a word like &ldquo;photo&rdquo;.</p>}
          {guides.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="font-semibold">Gift guides</p>
              <ul className="mt-2 flex flex-wrap gap-x-5">
                {guides.map((t) => <li key={t.slug}><Link href={`/${t.slug}/`} onClick={onClose} className="link inline-block py-1.5">{t.label}</Link></li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
