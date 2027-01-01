import React from 'react';
import Link from 'next/link';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import GiftDates from '@/components/GiftDates';
import { breadcrumbSchema } from '@/lib/schema';
import { events, people, styles } from '@/lib/occasions';

const trail = [{ label: 'Gifting dates', href: '/occasions/' }];

export default function OccasionsPage() {
  return (
    <>
      <Seo title="Gifting Dates in India 2027 — Rakhi, Diwali and More | UniqueIdeas.in" path="/occasions/" schema={[breadcrumbSchema(trail)]}
        description="Upcoming gifting dates in India, with a guide for each. Set a yearly reminder in your own calendar so you have time to order." />
      <div className="wrap pt-6">
        <Breadcrumbs trail={trail} />
        <h1 className="h-page mb-10 mt-5">Gifting dates</h1>
        <GiftDates count={8} heading="h2" />
        {[['By person', people], ['By occasion', events], ['By style', styles]].map(([title, tags]) => (
          <section key={title as string} className="mt-16">
            <h2 className="h-section mb-4">{title as string}</h2>
            <ul className="grid grid-cols-2 gap-x-6 border-t border-line sm:grid-cols-3 lg:grid-cols-5">
              {(tags as typeof people).map((t) => (
                <li key={t.slug} className="border-b border-line"><Link href={`/${t.slug}/`} className="block py-4 text-lg font-bold hover:text-rani">{t.label}</Link></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
