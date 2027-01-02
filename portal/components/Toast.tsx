import React from 'react';
import { useStore } from '@/lib/store';

export default function Toast() {
  const { toast } = useStore();
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
      {toast && <p className="rounded-full bg-ink px-5 py-3 font-semibold text-white ring-2 ring-white">{toast}</p>}
    </div>
  );
}
