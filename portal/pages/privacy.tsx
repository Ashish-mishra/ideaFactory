import React from 'react';
import Link from 'next/link';
import TextPage from '@/components/TextPage';

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy" heading="Privacy" path="/privacy/" description="What UniqueIdeas.in stores when you browse, save, vote or ask to be notified, and how to have it removed.">
      <div className="prose-plain">
        <p>Last updated 1 January 2027. You can browse this site without an account and without giving us your name.</p>
        <h2>What stays on your device</h2>
        <p>Saved gifts, recently viewed gifts and a note of which concepts you voted for are kept in your browser&apos;s storage. Calendar reminders are created on your device and are not sent to us. Clearing your browser data removes the stored items.</p>
        <h2>When you vote</h2>
        <p>We store your vote with a random ID made by your browser and a scrambled form of your IP address. We use these to stop repeat votes. Vote records expire after about 400 days; the vote totals stay.</p>
        <h2>When you ask to be notified</h2>
        <p>We store your mobile number, the gift you asked about and the time you agreed. We use the number only to message you about that gift. A copy of the request is sent to us by WhatsApp and email so we know about it. We don&apos;t sell your number.</p>
        <h2>When you suggest a gift</h2>
        <p>We store the text you send and the time. Please leave personal details out of it.</p>
        <h2>Who else is involved</h2>
        <p>The site and its data are hosted on Amazon Web Services, with the data kept in Mumbai. WhatsApp messages go through Meta. When you follow a link to CreateMyGift or BoxTales, that shop&apos;s own privacy policy applies, and the link tells the shop that you came from here.</p>
        <p>We don&apos;t use advertising cookies or third-party analytics on this site.</p>
        <h2>Having your number removed</h2>
        <p>Reply STOP to any WhatsApp message from us, or <Link href="/help/">contact us</Link> and ask for it to be deleted.</p>
      </div>
    </TextPage>
  );
}
