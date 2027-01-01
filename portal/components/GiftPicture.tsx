import React, { useEffect, useRef, useState } from 'react';
import IdeaArt from '@/components/IdeaArt';
import type { GiftItem } from '@/lib/catalogue';

/** Product photo or concept illustration, filling its parent. Falls back to the name if a photo fails to load. */
export default function GiftPicture({ gift, eager }: { gift: GiftItem; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // the error event may fire before React attaches its handler
    if (ref.current?.complete && ref.current.naturalWidth === 0) setFailed(true);
  }, []);
  if (gift.kind === 'idea') return <IdeaArt slug={gift.slug} name={gift.name} />;
  if (failed) {
    return <div className="grid h-full w-full place-items-center bg-marigold-soft p-[8%] text-center font-bold leading-tight [container-type:size]"><span className="[font-size:clamp(.5rem,7cqw,2rem)]">{gift.name}</span></div>;
  }
  return (
    <img
      ref={ref}
      src={gift.image}
      alt={gift.name}
      width={640}
      height={640}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className="block h-full w-full object-cover"
    />
  );
}
