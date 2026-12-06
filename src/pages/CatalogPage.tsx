import { useEffect } from 'react';
import { speciesImage, speciesNumber } from '../api';
import { Shell, Status } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';

export function CatalogPage() {
  const catalog = useCatalog();
  useEffect(() => { document.title = 'Catalog · Fakedex'; }, []);
  return <Shell count={catalog.status === 'ready' ? `${catalog.items.length} species` : catalog.status === 'error' ? 'Unavailable' : 'Loading…'}>
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-16" aria-busy={catalog.status === 'loading'}>
      <span className="text-xs font-bold tracking-widest text-orange-700 uppercase">Regional archive</span>
      <h1 className="mt-4 max-w-3xl text-5xl font-bold tracking-tight sm:text-7xl">Meet the Fakedex</h1>
      <p className="mt-5 max-w-lg leading-relaxed text-stone-500">An illustrated field guide to every discovered species in the region.</p>
      <Status message={catalog.status === 'loading' ? 'Loading species…' : catalog.status === 'error'
        ? 'Unable to load the catalog. Check your connection and try again.' : !catalog.items.length ? 'No species registered yet.' : ''}
        retry={catalog.status === 'error' ? () => void catalog.reload() : undefined} />
      {catalog.status === 'ready' && <section aria-label="Pokemon catalog" className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 xl:grid-cols-6">
        {catalog.items.map(pokemon => <a data-testid="pkmn-card" key={pokemon.number} href={`index.html?number=${pokemon.number}`}
          aria-label={`${speciesNumber(pokemon.number)} ${pokemon.name}`} className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white/90 shadow-sm transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-orange-500">
          <span className="absolute top-3 left-3 rounded-full border border-stone-200 bg-white/90 px-2 py-1 text-xs font-semibold text-stone-500">{speciesNumber(pokemon.number)}</span>
          <img src={speciesImage(pokemon.image)} alt={pokemon.name} loading="lazy" className="aspect-square w-full object-contain p-5 transition group-hover:scale-105" />
        </a>)}
      </section>}
    </main>
  </Shell>;
}
