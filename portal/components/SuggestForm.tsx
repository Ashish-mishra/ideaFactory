import React, { useState } from 'react';
import { postInterest } from '@/components/NotifyForm';
import { INTEREST_API } from '@/lib/site';

/** "What should we make?" box. Renders nothing until the interest API is configured. */
export default function SuggestForm() {
  const [idea, setIdea] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  if (!INTEREST_API) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const err = await postInterest('/suggest', { idea });
    setError(err ?? '');
    setState(err ? 'idle' : 'done');
  }

  return (
    <section className="wrap mt-24">
      <div className="grid gap-6 rounded-art bg-wash p-6 sm:p-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="h-section">Can&apos;t find the gift you have in mind?</h2>
          <p className="mt-3 text-ink-soft">Describe it. Your suggestion goes straight to the people who make the gifts.</p>
        </div>
        {state === 'done' ? <p role="status" className="self-center text-xl font-bold">Sent. Thank you for the idea.</p> : (
          <form onSubmit={submit}>
            <label htmlFor="suggest" className="font-semibold">Your idea</label>
            <textarea id="suggest" required minLength={10} maxLength={500} rows={4} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="A night light that plays my mother's lullaby" className="field mt-1" />
            <p className="mt-1 text-sm text-ink-soft">Please leave out names, numbers and other personal details.</p>
            {error && <p role="alert" className="mt-2 text-sm font-semibold text-rani-deep">{error}</p>}
            <button type="submit" disabled={state === 'sending'} className="btn btn-ink mt-3">{state === 'sending' ? 'Sending' : 'Send idea'}</button>
          </form>
        )}
      </div>
    </section>
  );
}
