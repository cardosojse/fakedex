import {displayName, pokemons, typeName} from "../catalog";
import {TypeBadges} from "./TypeBadges";
import {useState} from "react";
import {PokemonImage} from "./PokemonImage";

export function Catalog({
  query,
  onSelect,
}: {
  query: string;
  onSelect: (num: string) => void;
}) {
  const [type, setType] = useState("all");
  const types = [
    ...new Set(
      pokemons.flatMap((pokemon) => pokemon.pokemonTypes.map(typeName)),
    ),
  ].sort();
  const normalizedQuery = query.trim().replace(/^#/, "").toLowerCase();
  const results = pokemons.filter(
    (pokemon) =>
      (pokemon.name.toLowerCase().includes(normalizedQuery) ||
        pokemon.num.includes(normalizedQuery)) &&
      (type === "all" ||
        pokemon.pokemonTypes.some((item) => typeName(item) === type)),
  );
  return (
    <main className="catalog-main mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-10 sm:py-12">
      <div className="catalog-heading flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">The regional field guide</p>
          <h1>
            Every species.
            <br />A new discovery.
          </h1>
          <p className="mt-3">
            Explore the {pokemons.length} Pokémon of the Fakedex.
          </p>
        </div>
        <label className="type-filter flex flex-col gap-2">
          <span>Filter by type</span>
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="all">All types</option>
            {types.map((item) => (
              <option key={item} value={item}>
                {displayName(item)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="catalog-results my-6" role="status">
        {results.length} species{query.trim() && ` matching “${query.trim()}”`}
      </p>
      {results.length === 0 ? (
        <div className="empty-state">
          <h2>No Pokémon found</h2>
          <p>Try another name, number or type.</p>
          <button className="text-button mt-4" onClick={() => setType("all")}>
            Show all types
          </button>
        </div>
      ) : (
        <div className="catalog-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {results.map((pokemon) => (
            <button
              key={pokemon.num}
              className="catalog-card text-left"
              onClick={() => onSelect(pokemon.num)}
              aria-label={`View ${displayName(pokemon.name)}`}
            >
              <span className="catalog-number">No. {pokemon.num}</span>
              <div className="catalog-art">
                <PokemonImage path={pokemon.img} />
              </div>
              <h2>{displayName(pokemon.name)}</h2>
              <TypeBadges types={pokemon.pokemonTypes} />
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
