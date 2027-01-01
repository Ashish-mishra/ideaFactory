import React, { useCallback, useEffect, useState } from 'react';
import Seo from '@/components/Seo';
import OwnerReports from '@/components/OwnerReports';
import OwnerShops, { type ShopData } from '@/components/OwnerShops';
import { giftIdeas } from '@/data/giftIdeas';
import { merchantById } from '@/data/merchants';
import { giftById } from '@/lib/catalogue';
import { budgetLabel, interests } from '@/lib/intent';
import { tagBySlug } from '@/lib/occasions';
import { INTEREST_API } from '@/lib/site';

/** Owner-only report. The page is public but holds no data; the API needs the access key. */
type Rows = [string, number][];
interface Report {
  days: number;
  groups: Record<string, Rows>;
  suggestions: { idea: string; createdAt: string }[];
}

const person = (s: string) => tagBySlug(s)?.label ?? (s || 'Anyone');
const occasion = (s: string) => tagBySlug(s)?.label ?? (s || 'Any occasion');
/** Names of listed shops and their gifts, filled in once the shop data loads. */
const listed: Record<string, string> = { other: 'Another website', 'wishlist-link': 'link added to a wishlist' };
const shop = (s: string) => merchantById(s)?.name ?? listed[s] ?? s;
const item = (s: string) => giftIdeas.find((g) => g.id === s)?.name ?? giftById(`p:${s}`)?.name ?? listed[s] ?? s;
const brief = (k: string) => {
  const [who, when, budget, rush] = k.split('|');
  return [person(who), occasion(when), budgetLabel(budget) || 'any budget', rush && 'within a week'].filter(Boolean).join(', ');
};
const pair = (f: (s: string) => string) => (k: string) => { const [a, b] = k.split('|'); return `${shop(a)}: ${f(b)}`; };

const tables: { key: string; title: string; note: string; empty: string; label: (k: string) => string }[] = [
  { key: 'brief', title: 'What people are looking for', note: 'Person, occasion and budget chosen in the gift finder.', empty: 'No briefs yet.', label: brief },
  { key: 'unmet', title: 'Briefs with no match', note: 'Add gifts or shops for these first.', empty: 'Every brief found a match.', label: brief },
  { key: 'nores', title: 'Searches with no results', note: 'Words people used that the site has nothing for.', empty: 'Every search found something.', label: (k) => k },
  { key: 'search', title: 'All searches', note: 'The words people typed.', empty: 'No searches yet.', label: (k) => k },
  { key: 'like', title: 'Interests', note: 'What the person receiving the gift likes.', empty: 'None chosen yet.', label: (k) => interests.find(([v]) => v === k)?.[1] ?? k },
  { key: 'click', title: 'Where we sent people', note: 'Shop links pressed, by gift.', empty: 'No shop links pressed yet.', label: pair(item) },
  { key: 'clickfor', title: 'Who they were buying for', note: 'Shop links pressed after filling in a brief. Share these rows with a partner shop.', empty: 'None yet.', label: (k) => { const [s, p, o] = k.split('|'); return `${shop(s)}: ${person(p)}, ${occasion(o)}`; } },
  { key: 'page', title: 'Pages that send people to shops', note: 'Where the link was pressed.', empty: 'None yet.', label: (k) => k },
];

/** Search words come from the public, so stop a spreadsheet from running them as formulas. */
const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

function downloadCsv(r: Report) {
  const rows = tables.flatMap((t) => (r.groups[t.key] ?? []).map(([k, n]) => [t.title, t.label(k), n]));
  const csv = [['Report', 'Item', 'Count'], ...rows].map((x) => x.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv' }));
  a.download = `uniqueideas-demand-${r.days}-days.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function InsightsPage() {
  const [key, setKey] = useState('');
  const [days, setDays] = useState('30');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (k: string, d: string) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${INTEREST_API}/insights?days=${d}`, { headers: { Authorization: `Bearer ${k}` } });
      if (res.status === 401) { sessionStorage.removeItem('ui_insights'); setReport(null); throw new Error('That access key is not right.'); }
      if (!res.ok) throw new Error(res.status === 429 ? 'Too many tries. Wait a minute, then try again.' : 'The report could not be loaded. Try again in a minute.');
      setReport(await res.json());
      sessionStorage.setItem('ui_insights', k);
    } catch (e) {
      setError(e instanceof TypeError ? 'Could not reach the report. Check your connection.' : (e as Error).message);
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    const k = sessionStorage.getItem('ui_insights');
    if (k) { setKey(k); load(k, '30'); }
  }, [load]);

  const [, redraw] = useState(0);
  const names = useCallback((d: ShopData) => {
    d.shops.forEach((x) => { listed[x.id] = x.name; });
    d.listings.forEach((x) => { listed[x.item] = (x.live ?? x.draft).name; });
    redraw((n) => n + 1);
  }, []);

  const total = (k: string) => report?.groups.total?.find(([x]) => x === k)?.[1] ?? 0;
  const g = report?.groups ?? {};

  return (
    <>
      <Seo title="Insights | UniqueIdeas.in" description="Owner report." path="/insights/" noindex />
      <div className="wrap pt-10">
        <h1 className="h-page">Insights</h1>
        {!INTEREST_API && <p className="mt-4">This build isn&apos;t connected to the interest API. Set NEXT_PUBLIC_INTEREST_API and rebuild.</p>}
        {INTEREST_API && !report && (
          <form onSubmit={(e) => { e.preventDefault(); load(key, days); }} className="mt-6 max-w-md">
            <label className="block font-semibold">Access key<input type="password" autoComplete="current-password" required value={key} onChange={(e) => setKey(e.target.value)} className="field mt-1" /></label>
            <button type="submit" disabled={busy} className="btn btn-ink mt-4">{busy ? 'Opening' : 'Open report'}</button>
          </form>
        )}
        {error && <p role="alert" className="mt-4 font-semibold text-rani-deep">{error}</p>}
        {report && (
          <>
            <div className="mt-5 flex flex-wrap items-end gap-3">
              <label className="text-sm font-semibold">Period
                <select value={days} onChange={(e) => { setDays(e.target.value); load(key, e.target.value); }} className="field mt-1 text-base font-normal">
                  <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
                </select>
              </label>
              <button type="button" onClick={() => downloadCsv(report)} className="btn btn-line">Download CSV</button>
              <button type="button" onClick={() => { sessionStorage.removeItem('ui_insights'); setReport(null); setKey(''); }} className="link px-2 py-2.5">Lock</button>
            </div>
            <p className="mt-8 max-w-3xl text-xl" role="status">
              In the last {report.days} days you had: gift briefs <strong>{total('brief')}</strong>, searches <strong>{total('search')}</strong>, shop link presses <strong>{total('click')}</strong>, new wishlists <strong>{total('wishlist')}</strong>.
            </p>
            <OwnerShops accessKey={key} onData={names} />
            <OwnerReports accessKey={key} />
            <h2 className="h-section mt-16">Demand</h2>
            <div className="mt-6 grid gap-x-14 gap-y-12 lg:grid-cols-2">
              {tables.map((t) => (
                <section key={t.key}>
                  <h3 className="text-2xl">{t.title}</h3>
                  <p className="mb-3 mt-1 text-sm text-ink-soft">{t.note}</p>
                  {g[t.key]?.length ? (
                    <div className="max-h-96 overflow-y-auto border-t border-line" tabIndex={0} role="region" aria-label={t.title}>
                      <table className="w-full"><thead className="sr-only"><tr><th>Item</th><th>Count</th></tr></thead>
                        <tbody>{g[t.key].map(([k, n]) => <tr key={k} className="border-b border-line"><td className="py-2 pr-4 [overflow-wrap:anywhere]">{t.label(k)}</td><td className="py-2 pr-3 text-right font-semibold tabular-nums">{n}</td></tr>)}</tbody>
                      </table>
                    </div>
                  ) : <p className="border-t border-line py-3 text-ink-soft">{t.empty}</p>}
                </section>
              ))}
            </div>
            <section className="mt-14"><h2 className="h-section">Gift suggestions</h2>
              {report.suggestions.length ? <ul className="mt-4 border-t border-line">{report.suggestions.map((s) => <li key={s.createdAt} className="border-b border-line py-3">{s.idea} <span className="text-sm text-ink-soft">{s.createdAt.slice(0, 10)}</span></li>)}</ul> : <p className="mt-3 text-ink-soft">None yet.</p>}
            </section>
          </>
        )}
      </div>
    </>
  );
}
