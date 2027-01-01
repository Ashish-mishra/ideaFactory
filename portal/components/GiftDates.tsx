import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { upcoming } from '@/lib/occasions';
import { buildReminder, downloadReminder } from '@/lib/ics';
import { SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const away = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 60 ? `In ${n} days` : `In ${Math.round(n / 30.4)} months`);

/** Upcoming gifting dates plus a personal reminder that downloads to the visitor's own calendar. */
export default function GiftDates({ count = 5, heading: H = 'h3' }: { count?: number; heading?: 'h2' | 'h3' }) {
  const { say } = useStore();
  // worked out in the browser, since the page itself is built ahead of time
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [before, setBefore] = useState('14');

  function save(e: React.FormEvent) {
    e.preventDefault();
    downloadReminder(buildReminder(title.trim(), date, Number(before), `${SITE_URL}/gifts/`));
    say('Reminder downloaded. Open the file to add it to your calendar.');
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
      <ul className="border-t border-line" style={{ minHeight: `${count * 4.25}rem` }}>
        {now && upcoming(now, count).map((e) => (
          <li key={e.name + e.date} className="border-b border-line">
            <Link href={`/${e.slug}/`} className="group flex h-17 items-center gap-4">
              <span className="text-lg font-bold group-hover:text-rani sm:text-xl">{e.name}</span>
              <span className="ml-auto text-right text-ink-soft sm:w-32">{fmt(e.date)}</span>
              <span className={`hidden w-28 text-right sm:block ${e.days <= 45 ? 'font-semibold text-rani' : 'text-ink-soft'}`}>{away(e.days)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <form onSubmit={save} className="rounded-art bg-marigold-soft p-6">
        <H className="text-2xl">Never miss a birthday</H>
        <p className="mt-2">Add a yearly reminder to your own calendar, with time left to order. Nothing is sent to us.</p>
        <label className="mt-4 block text-sm font-semibold">What to remember
          <input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nani's birthday" className="field mt-1 text-base font-normal" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">Date
            <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field mt-1 text-base font-normal" />
          </label>
          <label className="block text-sm font-semibold">Remind me
            <select value={before} onChange={(e) => setBefore(e.target.value)} className="field mt-1 text-base font-normal">
              <option value="7">1 week before</option><option value="14">2 weeks before</option><option value="30">1 month before</option>
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn-ink mt-4 w-full">Download reminder</button>
      </form>
    </div>
  );
}
