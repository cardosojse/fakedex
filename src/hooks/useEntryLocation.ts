import { useCallback, useEffect, useState } from 'react';

export function useEntryLocation() {
  const [search, setSearch] = useState(location.search);
  useEffect(() => {
    const sync = () => setSearch(location.search);
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, []);
  const select = useCallback((number: number) => {
    const url = new URL(location.href);
    url.searchParams.set('number', String(number));
    if (url.href !== location.href) history.pushState(null, '', url);
    setSearch(url.search);
  }, []);
  return { requestedNumber: new URLSearchParams(search).get('number'), select };
}
