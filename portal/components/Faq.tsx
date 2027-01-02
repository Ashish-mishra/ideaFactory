import React from 'react';
import Icon from '@/components/Icon';

export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="max-w-3xl border-t border-line">
      {items.map((f) => (
        <details key={f.q} className="group border-b border-line">
          <summary className="flex list-none items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-rani [&::-webkit-details-marker]:hidden">
            {f.q}<Icon name="down" className="size-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="max-w-2xl pb-5 text-ink-soft">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
