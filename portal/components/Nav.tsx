import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Icon from '@/components/Icon';
import SearchDialog from '@/components/SearchDialog';
import { useStore } from '@/lib/store';
import { events, people, styles, type OccasionTag } from '@/lib/occasions';

const links = [
  { href: '/find/', label: 'Find a gift' },
  { href: '/gifts/', label: 'All gifts' },
  { href: '/popular/', label: 'Popular' },
  { href: '/ideas/', label: 'Vote for next' },
  { href: '/about/', label: 'About' },
];

function GuideList({ title, tags }: { title: string; tags: OccasionTag[] }) {
  return (
    <div>
      <p className="font-bold">{title}</p>
      <ul className="mt-1">
        {tags.map((t) => <li key={t.slug}><Link href={`/${t.slug}/`} className="block py-1.5 text-ink-soft hover:text-rani">{t.label}</Link></li>)}
      </ul>
    </div>
  );
}

export function Logo() {
  return <span className="text-[1.35rem] font-extrabold tracking-tight [font-stretch:118%]">uniqueideas.in</span>;
}

export default function Nav() {
  const router = useRouter();
  const { saved } = useStore();
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [guides, setGuides] = useState(false);
  const guidesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = () => { setMenu(false); setGuides(false); };
    router.events.on('routeChangeComplete', close);
    return () => router.events.off('routeChangeComplete', close);
  }, [router.events]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setSearch(true); }
      if (e.key === 'Escape') { setMenu(false); setGuides(false); }
    };
    const click = (e: MouseEvent) => { if (!guidesRef.current?.contains(e.target as Node)) setGuides(false); };
    document.addEventListener('keydown', key);
    document.addEventListener('click', click);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('click', click); };
  }, []);

  const current = (href: string) => (router.asPath.startsWith(href) ? 'page' as const : undefined);
  const item = 'rounded-full px-3.5 py-2 font-semibold hover:bg-wash aria-[current=page]:bg-wash';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <a href="#main" className="btn btn-ink absolute left-4 top-2 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="wrap flex h-16 items-center gap-2">
        <Link href="/" aria-label="UniqueIdeas.in home" className="mr-auto lg:mr-6"><Logo /></Link>

        <nav aria-label="Main" className="mr-auto hidden items-center gap-1 lg:flex">
          <Link href="/find/" aria-current={current('/find/')} className={item}>Find a gift</Link>
          <Link href="/gifts/" aria-current={current('/gifts/')} className={item}>All gifts</Link>
          <div ref={guidesRef} className="relative">
            <button type="button" aria-expanded={guides} aria-controls="guides" onClick={() => setGuides(!guides)} className={`${item} flex items-center gap-1`}>
              Gift guides <Icon name="down" className={`size-4 transition-transform ${guides ? 'rotate-180' : ''}`} />
            </button>
            {guides && (
              <div id="guides" className="absolute left-0 top-full mt-3 grid w-[34rem] grid-cols-3 gap-6 rounded-art border border-line bg-white p-6 shadow-[0_18px_40px_-12px_rgb(43_16_54/.28)]">
                <GuideList title="By person" tags={people} />
                <GuideList title="By occasion" tags={events} />
                <div>
                  <GuideList title="By style" tags={styles} />
                  <Link href="/occasions/" className="link mt-4 inline-block">Gifting dates</Link>
                </div>
              </div>
            )}
          </div>
          {links.slice(2).map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href)} className={item}>{l.label}</Link>)}
        </nav>

        <button type="button" onClick={() => setSearch(true)} aria-label="Search" className="grid size-11 place-items-center rounded-full hover:bg-wash"><Icon name="search" /></button>
        <Link href="/saved/" aria-label={`Saved gifts, ${saved.length}`} className="relative grid size-11 place-items-center rounded-full hover:bg-wash">
          <Icon name="heart" />
          {saved.length > 0 && <span aria-hidden="true" className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-rani px-1 text-xs font-bold leading-none text-white">{saved.length}</span>}
        </Link>
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="mobile-menu" aria-label="Menu" className="grid size-11 place-items-center rounded-full hover:bg-wash lg:hidden">
          <Icon name={menu ? 'close' : 'menu'} />
        </button>
      </div>

      {menu && (
        <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-white lg:hidden">
          <div className="wrap py-5">
            <ul>{links.map((l) => <li key={l.href}><Link href={l.href} aria-current={current(l.href)} className="block py-2.5 text-xl font-bold aria-[current=page]:text-rani">{l.label}</Link></li>)}</ul>
            <div className="mt-4 grid grid-cols-2 gap-6 border-t border-line pt-5">
              <GuideList title="By person" tags={people} />
              <div className="space-y-5"><GuideList title="By occasion" tags={events} /><GuideList title="By style" tags={styles} /></div>
            </div>
          </div>
        </nav>
      )}
      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </header>
  );
}
