import React from 'react';
import Link from 'next/link';

export default function Breadcrumbs({ trail }: { trail: { label: string; href: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
      <ol className="flex flex-wrap gap-x-2">
        <li><Link href="/" className="link">Home</Link></li>
        {trail.map((t, i) => (
          <li key={t.href} className="flex gap-x-2">
            <span aria-hidden="true">/</span>
            {i === trail.length - 1 ? <span aria-current="page">{t.label}</span> : <Link href={t.href} className="link">{t.label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
