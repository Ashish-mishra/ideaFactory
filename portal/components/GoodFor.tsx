import React from 'react';
import Link from 'next/link';
import { tagBySlug } from '@/lib/occasions';

export default function GoodFor({ slugs }: { slugs: string[] }) {
  return (
    <div>
      <h2 className="text-2xl">Gift guides it fits</h2>
      <ul className="mt-3 flex flex-wrap gap-x-5">
        {slugs.map((s) => <li key={s}><Link href={`/${s}/`} className="link inline-block py-1.5">{tagBySlug(s)?.label}</Link></li>)}
      </ul>
    </div>
  );
}
