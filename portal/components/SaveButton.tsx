import React from 'react';
import Icon from '@/components/Icon';
import { useStore } from '@/lib/store';

export default function SaveButton({ id, name, withLabel }: { id: string; name: string; withLabel?: boolean }) {
  const { saved, toggleSaved } = useStore();
  const on = saved.includes(id);
  return (
    <button
      type="button"
      onClick={() => toggleSaved(id)}
      aria-pressed={on}
      aria-label={withLabel ? undefined : `Save ${name}`}
      className={withLabel ? 'btn btn-line' : `grid size-11 place-items-center rounded-full bg-white ${on ? 'text-rani' : 'text-ink hover:text-rani'}`}
    >
      <Icon name="heart" filled={on} />
      {withLabel && (on ? 'Saved' : 'Save')}
    </button>
  );
}
