import React from 'react';
import TextPage from '@/components/TextPage';

export default function TermsPage() {
  return (
    <TextPage title="Terms" heading="Terms" path="/terms/" description="The terms for using UniqueIdeas.in: orders, concepts, voting and suggestions.">
      <div className="prose-plain">
        <p>Last updated 1 January 2027.</p>
        <h2>Orders</h2>
        <p>We don&apos;t take orders or payments on this site. Buying happens on CreateMyGift or BoxTales, under that shop&apos;s terms, delivery and returns policies. Prices here can lag behind the shop. The price on the shop page is the one that counts.</p>
        <h2>Other shops</h2>
        <p>We link to shops we don&apos;t run. We don&apos;t control their prices, stock, delivery or service, and a link isn&apos;t a guarantee of quality. Your contract is with the shop you buy from.</p>
        <h2>Wishlists</h2>
        <p>You&apos;re responsible for what you put on a wishlist. Don&apos;t use one for spam, scams, illegal goods, harassment, or someone else&apos;s private details. We may remove a list that breaks these rules. Lists and their links are made by visitors, and we don&apos;t check them before they appear.</p>
        <h2>Concepts</h2>
        <p>Concepts are ideas, not offers for sale. We may change one, or never make it. A vote or a notification request doesn&apos;t reserve anything and doesn&apos;t oblige you to buy.</p>
        <h2>Voting</h2>
        <p>One vote per concept per person, please. We may remove votes that look automated.</p>
        <h2>Suggestions</h2>
        <p>If you send us a gift idea, you agree that we may make and sell something based on it without payment. Don&apos;t send anything you want to keep confidential.</p>
      </div>
    </TextPage>
  );
}
