import React from 'react';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import Catalogue from '@/components/Catalogue';
import { breadcrumbSchema } from '@/lib/schema';

const trail = [{ label: 'All gifts', href: '/gifts/' }];

export default function GiftsPage() {
  return (
    <>
      <Seo title="All Unique Gifts — Filter by Person and Occasion | UniqueIdeas.in" path="/gifts/" schema={[breadcrumbSchema(trail)]}
        description="Browse every unique gift and concept on UniqueIdeas.in. Filter by who it's for, the occasion and whether you can order it now." />
      <div className="wrap pt-6">
        <Breadcrumbs trail={trail} />
        <h1 className="h-page mb-8 mt-5">All gifts</h1>
        <Catalogue />
      </div>
    </>
  );
}
