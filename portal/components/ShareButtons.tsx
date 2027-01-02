import React from 'react';
import { useStore } from '@/lib/store';

export default function ShareButtons({ text, url }: { text: string; url: string }) {
  const { say } = useStore();
  async function copy() {
    try { await navigator.clipboard.writeText(url); say('Link copied'); }
    catch { say("Couldn't copy. Copy the address from your browser instead."); }
  }
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" className="link py-2">Share on WhatsApp</a>
      <button type="button" onClick={copy} className="link py-2">Copy link</button>
    </p>
  );
}
