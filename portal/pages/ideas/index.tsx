import React from 'react';
import Seo from '@/components/Seo';
import Breadcrumbs from '@/components/Breadcrumbs';
import Catalogue from '@/components/Catalogue';
import SuggestForm from '@/components/SuggestForm';
import { breadcrumbSchema } from '@/lib/schema';

const trail = [{ label: 'Vote for next', href: '/ideas/' }];

export default function IdeasPage() {
  return (
    <>
      <Seo title="New Gift Ideas — Vote for What We Make Next | UniqueIdeas.in" path="/ideas/" schema={[breadcrumbSchema(trail)]}
        description="Gift concepts from voice frames to pixel clocks. Vote for the ones you'd buy and help decide which we make first." />
      <div className="wrap pt-6">
        <Breadcrumbs trail={trail} />
        <h1 className="h-page mt-5">Vote for what we make next</h1>
        <p className="mb-8 mt-4 max-w-2xl text-lg text-ink-soft">None of these are on sale yet. Some are new, and some already sell in India at prices we think we can beat. Open one to vote.</p>
        <Catalogue only="idea" />
      </div>
      <SuggestForm />
    </>
  );
}
