import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';

type Query = Record<string, string | string[] | undefined>;

/**
 * State kept in the page's query string, so filters survive reload, back and sharing.
 * URL updates land a moment after the state they came from. While one of ours is in
 * flight the URL is out of date, so we don't read it back over newer input.
 * `parse` and `serialise` must be defined outside the component.
 */
export function useUrlState<T>(initial: T, parse: (q: Query) => T, serialise: (v: T) => Record<string, string>): [T, (v: T) => void] {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const writing = useRef<object | null>(null);

  useEffect(() => {
    if (router.isReady && !writing.current) setValue(parse(router.query));
  }, [router.isReady, router.query, parse]);

  const update = useCallback((next: T) => {
    setValue(next);
    const mine = {};
    writing.current = mine;
    const done = () => { if (writing.current === mine) writing.current = null; };
    router.replace({ pathname: router.pathname, query: serialise(next) }, undefined, { shallow: true, scroll: false }).then(done, done);
  }, [router, serialise]);

  return [value, update];
}
