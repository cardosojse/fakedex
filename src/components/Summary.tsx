import {displayName} from "../catalog";
import type {Pokemon} from "../types";
import {TypeBadges} from "./TypeBadges";
import {EvolutionChain} from "./EvolutionChain";

export function Summary({
  pokemon,
  selectedVariant,
  onSelect,
}: {
  pokemon: Pokemon;
  selectedVariant: string;
  onSelect: (num: string, variant?: string) => void;
}) {
  return (
    <section className="summary" aria-label="Pokémon summary">
      <div className="section-caption flex items-center justify-between">
        <h2>Pokémon summary</h2>
        <span>No. {pokemon.num}</span>
      </div>
      <dl className="summary-table">
        <div>
          <dt>Name</dt>
          <dd>{displayName(pokemon.name)}</dd>
        </div>
        <div>
          <dt>Type</dt>
          <dd>
            <TypeBadges types={pokemon.pokemonTypes} />
          </dd>
        </div>
        <div>
          <dt>Category</dt>
          <dd>
            {pokemon.category ?? (
              <span className="missing-value">Not specified</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Abilities</dt>
          <dd>
            {pokemon.ability ?? (
              <span className="missing-value">Not specified</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Height</dt>
          <dd>
            {pokemon.height ?? (
              <span className="missing-value">Not specified</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>
            {pokemon.weight ?? (
              <span className="missing-value">Not specified</span>
            )}
          </dd>
        </div>
      </dl>
      {pokemon.description && (
        <section className="dex-entry" aria-label="Pokédex description">
          <div className="section-caption">
            <h2>Dex entry</h2>
          </div>
          <p lang="pt-BR">{pokemon.description}</p>
        </section>
      )}
      {pokemon.evolution.length > 0 || pokemon.forms?.length ? (
        <EvolutionChain
          pokemon={pokemon}
          selectedVariant={selectedVariant}
          onSelect={onSelect}
        />
      ) : null}
    </section>
  );
}
