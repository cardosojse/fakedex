import { asset, displayName, typeName } from '../catalog';
import type { Pokemon } from '../types';
import { PokemonImage } from './PokemonImage';

export function TypeBadges({ types }: { types: string[] }) {
  if (types.length === 0) return <span className="missing-value">Not specified</span>;
  return <div className="flex flex-wrap gap-2">{types.map((type) => <span key={type} className="type-badge"><img src={asset(type)} alt={typeName(type)} /></span>)}</div>;
}

export function Summary({ pokemon, onSelect }: { pokemon: Pokemon; onSelect: (num: string) => void }) {
  return <section className="summary" aria-label="Pokémon summary">
    <div className="section-caption flex items-center justify-between"><h2>Pokémon summary</h2><span>No. {pokemon.num}</span></div>
    <dl className="summary-table">
      <div><dt>Name</dt><dd>{displayName(pokemon.name)}</dd></div>
      <div><dt>Type</dt><dd><TypeBadges types={pokemon.pokemonTypes} /></dd></div>
      <div><dt>Category</dt><dd>{pokemon.category ?? <span className="missing-value">Not specified</span>}</dd></div>
      <div><dt>Abilities</dt><dd>{pokemon.ability ?? <span className="missing-value">Not specified</span>}</dd></div>
      <div><dt>Height</dt><dd>{pokemon.height ?? <span className="missing-value">Not specified</span>}</dd></div>
      <div><dt>Weight</dt><dd>{pokemon.weight ?? <span className="missing-value">Not specified</span>}</dd></div>
    </dl>
    {pokemon.description && <section className="dex-entry" aria-label="Pokédex description"><div className="section-caption"><h2>Dex entry</h2></div><p lang="pt-BR">{pokemon.description}</p></section>}
    {pokemon.evolution.length > 0 && <section className="evolution-section" aria-label="Evolution chain">
      <div className="section-caption"><h2>Evolution</h2></div>
      <div className="evolution-list flex items-start justify-center gap-2 sm:gap-4">
        {pokemon.evolution.map((stage) => <button key={stage.num} className={`evolution-card ${stage.num === pokemon.num ? 'current' : ''}`} onClick={() => onSelect(stage.num)} aria-label={`View ${displayName(stage.name)}`} aria-current={stage.num === pokemon.num ? 'true' : undefined}>
          <div className="evolution-image"><PokemonImage path={stage.img} /></div>
          <span className="evolution-number">No. {stage.num}</span>
          <span className="evolution-name">{displayName(stage.name)}</span>
        </button>)}
      </div>
    </section>}
  </section>;
}
