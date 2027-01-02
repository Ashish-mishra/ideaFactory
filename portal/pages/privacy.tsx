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
        <h2>When you search or use the gift finder</h2>
        <p>We add to anonymous daily totals: which people, occasions, budgets and interests were chosen, which words were searched, and which shop links were pressed. The totals can&apos;t be traced to you. Your IP address is used in scrambled form for a few minutes to block abuse, and for about a day so that one person counts only once towards our popular gifts lists. When you describe someone in the gift finder, your sentence is read in your browser and isn&apos;t sent to us. We count only the answers it filled in, and words we had no gifts for. We remove email addresses and long numbers from searches, and we count nothing if your browser sends a Global Privacy Control signal. Totals are kept for about 400 days, and we may share them with shops, for example to say how many people looked for Diwali gifts.</p>
        <h2>When you make a wishlist</h2>
        <p>We store its name, occasion, date, note and gifts. Anyone with the link can see them, so leave out addresses, phone numbers and birth years. We ask search engines not to list wishlists. The private editing link is kept in your browser, and we store only a scrambled form of it. When a friend marks a gift as taken, we store that it&apos;s taken, not who they are. You can delete a list at any time. Otherwise we delete it about 400 days after its last change. If someone reports a list, we can read it and may remove it.</p>
        <h2>When you apply to list a shop</h2>
        <p>We store the shop name, website, email address and description you send, and use them to reply to you. If we decline, we delete the application. If we approve it, you get an account: we store your email address and the gifts you add, and your password is held by Amazon Cognito in a form we can&apos;t read. Your shop&apos;s name, website, description and approved gifts are public. Your sign-in is kept in your browser until you close the tab or sign out. <Link href="/help/">Ask us</Link> to close the account and we delete all of it, except anonymous link counts.</p>
        <h2>When you suggest a gift</h2>
        <p>We store the text you send and the time. Please leave personal details out of it.</p>
        <h2>Who else is involved</h2>
        <p>The site and its data are hosted on Amazon Web Services, with the data kept in Mumbai. WhatsApp messages go through Meta. When you follow a link to any shop, that shop&apos;s own privacy policy applies. Links to CreateMyGift and BoxTales tell them that you came from here.</p>
        <p>We don&apos;t use advertising cookies or third-party analytics on this site.</p>
        <h2>Having your number removed</h2>
        <p>Reply STOP to any WhatsApp message from us, or <Link href="/help/">contact us</Link> and ask for it to be deleted.</p>
      </div>
    </TextPage>
  );
}
