import { Fragment, useCallback, useEffect, useState } from 'react';
import { api, ApiError, speciesImage, speciesNumber } from '../api';
import { Button, inputClass, panel, Shell, Status } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useEntryLocation } from '../hooks/useEntryLocation';
import type { Pokemon } from '../types';

function SpeciesDetails({ pokemon, catalog, navigate }: { pokemon: Pokemon; catalog: Pokemon[]; navigate: (offset: number) => void }) {
  const [shiny, setShiny] = useState(false);
  const [alternate, setAlternate] = useState(false);
  const shinyAvailable = alternate ? pokemon.alternateShinyImage : pokemon.shinyImage;
  const image = alternate ? (shiny ? pokemon.alternateShinyImage : pokemon.alternateImage) : (shiny ? pokemon.shinyImage : pokemon.image);
  const info = [
    ['Category', pokemon.category, 'pkmn-category'], ['Ability', pokemon.ability, 'pkmn-ability'],
    ['Height', pokemon.heightMeters == null ? 'Unknown' : `${pokemon.heightMeters} m`, 'pkmn-height'],
    ['Weight', pokemon.weightKg == null ? 'Unknown' : `${pokemon.weightKg} kg`, 'pkmn-weight'],
  ];
  return <>
    <section className="mb-5 flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50 p-3 sm:p-5">
      <Button data-testid="prev-btn" aria-label="Previous Pokemon" disabled={catalog.length < 2} onClick={() => navigate(-1)}><span aria-hidden="true">←</span><span className="ml-2 hidden sm:inline">Previous</span></Button>
      <div className="min-w-0 text-center"><h1 data-testid="pkmn-name" className="truncate text-xl font-bold tracking-tight sm:text-4xl">{pokemon.name}</h1>
        <p className="mt-1 text-sm text-stone-400">No. <span data-testid="pkmn-num">{speciesNumber(pokemon.number)}</span></p></div>
      <Button data-testid="next-btn" aria-label="Next Pokemon" disabled={catalog.length < 2} onClick={() => navigate(1)}><span className="mr-2 hidden sm:inline">Next</span><span aria-hidden="true">→</span></Button>
    </section>
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <section className="relative grid min-h-80 place-items-center overflow-hidden rounded-3xl border border-stone-200 bg-[radial-gradient(circle_at_center,#ffffff_18%,#e9f0e6_75%)] sm:min-h-110 lg:min-h-150">
        <span className="absolute top-5 left-6 text-[10px] font-bold tracking-[.2em] text-stone-400">SPECIMEN</span>
        <img data-testid="pkmn-img" src={speciesImage(image)} alt={`${pokemon.name}${alternate ? ' alternate form' : ''}${shiny ? ' shiny' : ''}`}
          className="max-h-130 w-[88%] object-contain py-8 drop-shadow-2xl transition hover:-translate-y-1" />
        <span aria-hidden="true" className="absolute right-6 bottom-6 h-1.5 w-12 rounded-full bg-orange-500" />
      </section>
      <div className="flex flex-col gap-4">
        <section className={panel}><p data-testid="pkmn-text" className="text-sm leading-relaxed text-stone-500">{pokemon.description || 'No description available.'}</p></section>
        <section className={`${panel} flex items-center gap-2`}>
          <h2 className="mr-auto font-semibold">Versions</h2>
          <Button data-testid="btn-shiny" aria-label="Toggle shiny version" aria-pressed={shiny} disabled={!shinyAvailable} onClick={() => setShiny(value => !value)}><span aria-hidden="true" className="text-orange-600">✦</span></Button>
          {pokemon.alternateImage && <Button data-testid="btn-form" aria-label="Toggle alternate form" aria-pressed={alternate} onClick={() => { setAlternate(value => !value); setShiny(false); }}><span aria-hidden="true">⇄</span></Button>}
        </section>
        <section className="grid flex-1 grid-cols-2 gap-px overflow-hidden rounded-3xl border border-emerald-200 bg-emerald-200">
          {info.map(([label, value, testId]) => <div key={label} className="flex min-h-24 flex-col items-center justify-center bg-emerald-700 p-4 text-center text-white">
            <h2 className="text-xs tracking-widest text-emerald-100 uppercase">{label}</h2><p data-testid={testId} className="mt-2 font-semibold">{value}</p>
          </div>)}
        </section>
        <section className={panel}><h2 className="mb-3 font-semibold">Type</h2><div className="flex gap-2">{pokemon.types.map(type => <img key={type} src={`images/pkmn-type/${type.toLowerCase()}.png`} alt={type} className="w-28 rounded-md sm:w-32" />)}</div></section>
      </div>
    </div>
    {!!pokemon.evolutions.length && <section data-testid="evolution__section" className="mt-5 rounded-3xl border border-amber-200 bg-amber-100/80 p-6 sm:p-8">
      <h2 className="text-xl font-bold">Evolution</h2><div className="mt-6 flex flex-col items-center justify-center gap-6 sm:flex-row sm:flex-wrap">
        {pokemon.evolutions.map((number, index) => {
          const stage = number === pokemon.number ? pokemon : catalog.find(item => item.number === number);
          return <Fragment key={number}>{index > 0 && <span aria-hidden="true" className="text-3xl text-amber-800 sm:-rotate-90">↓</span>}
            <a data-testid="evolution-link" href={`index.html?number=${number}`} className="rounded-xl text-center focus-visible:outline-2 focus-visible:outline-orange-500">
              <div className="mx-auto mb-3 grid size-36 place-items-center overflow-hidden rounded-full border-4 border-white bg-white/50 shadow-md">
                {stage && <img src={speciesImage(stage.image)} alt={stage.name} className="size-full object-contain" />}
              </div><p className="font-semibold">{stage?.name || 'Species'} · {speciesNumber(number)}</p>
            </a></Fragment>;
        })}
      </div>
    </section>}
  </>;
}

export function DetailPage() {
  const catalog = useCatalog();
  const { requestedNumber, select } = useEntryLocation();
  const [pokemon, setPokemon] = useState<Pokemon | null>(null);
  const [entryStatus, setEntryStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchError, setSearchError] = useState('');
  const invalidNumber = requestedNumber !== null && (!/^[1-9]\d*$/.test(requestedNumber) || Number(requestedNumber) > 2147483647);
  const selectedNumber = invalidNumber ? null : requestedNumber === null ? catalog.items[0]?.number ?? null : Number(requestedNumber);
  useEffect(() => {
    if (catalog.status !== 'ready' || !catalog.items.length || selectedNumber === null) return;
    const controller = new AbortController();
    setPokemon(null);
    setEntryStatus('loading');
    api.get(selectedNumber, controller.signal).then(result => {
      if (!controller.signal.aborted) { setPokemon(result); setEntryStatus('ready'); }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setEntryStatus(error instanceof ApiError && error.status === 404 ? 'missing' : 'error');
    });
    return () => controller.abort();
  }, [catalog.status, catalog.items.length, selectedNumber, retry]);
  const visiblePokemon = catalog.status === 'ready' && entryStatus === 'ready' && pokemon?.number === selectedNumber ? pokemon : null;
  useEffect(() => { document.title = visiblePokemon ? `${visiblePokemon.name} · Fakedex` : 'Fakedex'; }, [visiblePokemon]);
  const navigate = useCallback((offset: number) => {
    if (!visiblePokemon || catalog.items.length < 2) return;
    const index = catalog.items.findIndex(item => item.number === visiblePokemon.number);
    select(catalog.items[(index + offset + catalog.items.length) % catalog.items.length].number);
  }, [visiblePokemon, catalog.items, select]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); navigate(event.key === 'ArrowLeft' ? -1 : 1); }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [navigate]);

  let message = '';
  if (catalog.status === 'loading') message = 'Loading species…';
  else if (catalog.status === 'error') message = 'Unable to load the catalog. Check your connection and try again.';
  else if (!catalog.items.length) message = 'No species registered yet.';
  else if (invalidNumber) message = 'Invalid species number. Search for a species or open the catalog.';
  else if (entryStatus === 'missing') message = 'Species not found. Search for another number or name, or open the catalog.';
  else if (entryStatus === 'error') message = 'Unable to load this species. Check your connection and try again.';
  else if (!visiblePokemon) message = 'Loading species…';

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    const match = /^\d+$/.test(value) ? catalog.items.find(item => item.number === Number(value)) : catalog.items.find(item => item.name.toLowerCase() === value.toLowerCase());
    if (!match) { setSearchError('No species found. Enter a registered number or an exact name.'); return; }
    setSearchError(''); setQuery(''); setSearchOpen(false); select(match.number);
    if (match.number === selectedNumber) setRetry(value => value + 1);
  }
  const retryLoad = () => { if (catalog.status === 'error') void catalog.reload(); else setRetry(value => value + 1); };
  return <Shell count={catalog.status === 'ready' ? `${catalog.items.length} species` : catalog.status === 'error' ? 'Unavailable' : 'Loading…'}
    actions={<Button data-testid="search-toggle" aria-label="Search Pokemon" aria-expanded={searchOpen} onClick={() => setSearchOpen(value => !value)}>Search</Button>}>
    {searchOpen && <form onSubmit={search} className="mx-auto max-w-7xl px-4 pt-5 sm:px-8">
      <div className="flex gap-2"><label htmlFor="search-input" className="sr-only">Number or name</label>
        <input id="search-input" autoFocus type="search" placeholder="Enter a number or name…" className={inputClass} value={query}
          disabled={catalog.status !== 'ready' || !catalog.items.length} onChange={event => { setQuery(event.target.value); setSearchError(''); }} />
        <Button aria-label="Close search" onClick={() => setSearchOpen(false)}>×</Button></div>
      {searchError && <p data-testid="error-msg" role="alert" className="mt-2 text-sm text-red-700">{searchError}</p>}
    </form>}
    <div className="mx-auto max-w-7xl px-4 sm:px-8"><Status message={message} retry={catalog.status === 'error' || (catalog.status === 'ready' && !!catalog.items.length && !invalidNumber && (entryStatus === 'error' || entryStatus === 'missing')) ? retryLoad : undefined} /></div>
    <main hidden={!visiblePokemon} aria-busy={!visiblePokemon} className={`${panel} mx-4 my-6 max-w-7xl sm:mx-8 lg:mx-auto lg:my-8`}>
      {visiblePokemon && <SpeciesDetails key={visiblePokemon.number} pokemon={visiblePokemon} catalog={catalog.items} navigate={navigate} />}
    </main>
  </Shell>;
}
