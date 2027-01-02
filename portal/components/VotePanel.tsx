import React, { useState } from 'react';
import Icon from '@/components/Icon';
import NotifyForm from '@/components/NotifyForm';
import { voteKey } from '@/lib/catalogue';
import { useStore } from '@/lib/store';

export default function VotePanel({ slug, name, children }: { slug: string; name: string; children?: React.ReactNode }) {
  const { counts, voted, vote } = useStore();
  const [busy, setBusy] = useState(false);
  const key = voteKey(slug);
  const on = !!voted[key];
  const n = counts[key] ?? 0;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} aria-pressed={on} className={`btn ${on ? 'btn-ink' : 'btn-rani'}`}
          onClick={async () => { setBusy(true); await vote(slug); setBusy(false); }}>
          {on && <Icon name="check" />}{on ? "You'd buy this" : "I'd buy this"}
        </button>
        {children}
      </div>
      <p className="text-ink-soft">
        {on ? 'Your vote is in. Press again to take it back. ' : ''}
        {n > 0 ? `${n} ${n === 1 ? 'person has' : 'people have'} voted for this.` : on ? '' : 'No votes yet. Yours would be the first.'}
      </p>
      {on && <NotifyForm slug={slug} name={name} />}
    </div>
  );
}
