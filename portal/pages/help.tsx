import React from 'react';
import TextPage from '@/components/TextPage';
import Faq from '@/components/Faq';
import { helpFaq } from '@/lib/help';
import { faqSchema } from '@/lib/schema';
import { brandConfig } from '@/data/products';
import { WHATSAPP_NUMBER, shopUrl } from '@/lib/site';

export default function HelpPage() {
  return (
    <TextPage title="Help" heading="Help" path="/help/" description="How ordering, pre-orders, voting and saved gifts work on UniqueIdeas.in, and who to contact about an order." schema={[faqSchema(helpFaq)]}>
      <Faq items={helpFaq} />
      <section className="mt-14">
        <h2 className="h-section">Contact</h2>
        <p className="mt-2 max-w-xl text-ink-soft">For an order, go to the shop you bought from.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {WHATSAPP_NUMBER && <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="btn btn-rani">Message us on WhatsApp</a>}
          {Object.entries(brandConfig).map(([k, b]) => <a key={k} href={shopUrl(b.siteUrl, 'help')} target="_blank" rel="noopener noreferrer" className="btn btn-line">{b.label}</a>)}
        </div>
      </section>
    </TextPage>
  );
}
