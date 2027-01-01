import React from 'react';
import Link from 'next/link';
import TextPage from '@/components/TextPage';
import SuggestForm from '@/components/SuggestForm';
import { brandConfig } from '@/data/products';
import { shopUrl } from '@/lib/site';

export default function AboutPage() {
  return (
    <>
      <TextPage title="About us" heading="We make gifts, and let you pick the next one" path="/about/"
        description="UniqueIdeas.in is run by the team behind CreateMyGift and BoxTales. We sell personalised gifts and let visitors vote on what we make next.">
        <div className="prose-plain text-lg">
          <p>UniqueIdeas.in is run by the team behind CreateMyGift and BoxTales. It does two jobs: it shows the gifts we sell today, and it shows the ones we are thinking about making.</p>
          <p>Every concept here is something we could make ourselves, using audio electronics, acrylic and laser work, 3D printing and print. We publish it before we build it, so your votes can tell us whether it is worth making.</p>
          <p>Our gift guides also include ideas we don&apos;t sell, because sometimes the right gift is a letter or a day out. Where we link to our own shops, we say so.</p>
        </div>
        <h2 className="h-section mb-6 mt-14">Our shops</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {Object.entries(brandConfig).map(([k, b], i) => (
            <section key={k} className={`rounded-art p-6 sm:p-10 ${i ? 'bg-wash' : 'bg-marigold-soft'}`}>
              <h3 className="text-3xl">{b.label}</h3>
              <p className="mb-6 mt-2">{b.about}</p>
              <a href={shopUrl(b.siteUrl, 'about')} target="_blank" rel="noopener noreferrer" className="btn btn-ink">Visit {b.label}</a>
            </section>
          ))}
        </div>
        <p className="mt-10"><Link href="/ideas/" className="btn btn-rani">Vote for a concept</Link></p>
      </TextPage>
      <SuggestForm />
    </>
  );
}
