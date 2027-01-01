import React, { useEffect } from 'react';
import { GiftGrid } from '@/components/GiftCard';
import { giftById, relatedGifts, type GiftItem } from '@/lib/catalogue';
import { useStore } from '@/lib/store';

/** Related gifts, then anything else this visitor opened lately. Also records the current visit. */
export default function MoreGifts({ gift }: { gift: GiftItem }) {
  const { recent, markViewed } = useStore();
  useEffect(() => markViewed(gift.id), [gift.id, markViewed]);
  const related = relatedGifts(gift, 3);
  const seen = recent.filter((id) => id !== gift.id && !related.some((r) => r.id === id)).map(giftById).filter((g): g is GiftItem => !!g).slice(0, 3);
  return (
    <>
      <section className="mt-24"><h2 className="h-section mb-8">Similar gifts</h2><GiftGrid gifts={related} /></section>
      {seen.length > 0 && <section className="mt-20"><h2 className="h-section mb-8">You looked at</h2><GiftGrid gifts={seen} /></section>}
    </>
  );
}
