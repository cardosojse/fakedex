import {Fragment} from "react";
import {displayName, pokemons} from "../catalog";
import type {Evolution, Pokemon} from "../types";
import {PokemonImage} from "./PokemonImage";
import {TypeBadges} from "./TypeBadges";

type Props = {
  pokemon: Pokemon;
  selectedVariant: string;
  onSelect: (num: string, variant?: string) => void;
};

function Connector({
  stage,
  reversible = false,
}: {
  stage?: Evolution;
  reversible?: boolean;
}) {
  const label = reversible
    ? "Alternate form — changes in both directions"
    : [stage?.level && `Level ${stage.level}`, stage?.method]
        .filter(Boolean)
        .join(" · ");
  return (
    <div
      className={`evolution-connector ${reversible ? "reversible" : ""}`}
      role="img"
      aria-label={label || "Evolves into"}
    >
      <span className="evolution-arrows" aria-hidden="true">
        <span>→</span>
        {reversible && <span>←</span>}
      </span>
      {label && (
        <span className="evolution-method" aria-hidden="true">
          {reversible ? "Alternate form" : label}
        </span>
      )}
    </div>
  );
}

export function EvolutionChain({pokemon, selectedVariant, onSelect}: Props) {
  const stages = pokemon.evolution;
  const hasBranches = stages.some((stage) => stage.evolvesFrom);
  const chains: Evolution[][] = hasBranches
    ? stages
        .filter(
          (stage) => !stages.some((child) => child.evolvesFrom === stage.num),
        )
        .map((leaf) => {
          const chain = [leaf];
          let parent = stages.find((stage) => stage.num === leaf.evolvesFrom);
          while (parent && !chain.includes(parent)) {
            chain.unshift(parent);
            parent = stages.find((stage) => stage.num === parent!.evolvesFrom);
          }
          return chain;
        })
    : [stages];
  const base = pokemons.find((entry) => entry.num === pokemon.num)!;
  const formSelected = selectedVariant.startsWith("alternate");
  function card(
    entry: {num: string; name: string; img: string; pokemonTypes: string[]},
    variant = "normal",
  ) {
    const current =
      entry.num === pokemon.num && (variant === "alternate") === formSelected;
    return (
      <button
        className={`evolution-card ${current ? "current" : ""}`}
        onClick={() => onSelect(entry.num, variant)}
        aria-label={`View ${displayName(entry.name)}`}
        aria-current={current ? "true" : undefined}
      >
        <div className="evolution-image">
          <PokemonImage path={entry.img} />
        </div>
        <span className="evolution-number">No. {entry.num}</span>
        <span className="evolution-name">{displayName(entry.name)}</span>
        <div className="evolution-types">
          <TypeBadges types={entry.pokemonTypes} />
        </div>
      </button>
    );
  }
  return (
    <section className="evolution-section" aria-label="Evolution chain">
      <div className="section-caption">
        <h2>
          Evolution{base.forms?.length && !stages.length ? " & forms" : ""}
        </h2>
      </div>
      {stages.length > 0 &&
        chains.map((chain) => (
          <div
            className="evolution-list"
            key={chain.map((stage) => stage.num).join("-")}
          >
            {chain.map((stage, index) => (
              <Fragment key={stage.num}>
                {index > 0 && <Connector stage={stage} />}
                {card(pokemons.find((entry) => entry.num === stage.num)!)}
              </Fragment>
            ))}
          </div>
        ))}
      {base.forms?.map((form) => (
        <div className="evolution-form-group" key={form.id}>
          {stages.length > 0 && (
            <h3 className="evolution-form-heading">Alternate forms</h3>
          )}
          <div className="evolution-list evolution-forms">
            {card(base)}
            <Connector reversible />
            {card(
              {
                num: base.num,
                name: form.name,
                img: base.altForm || "images/pkmn-img/placeholder.png",
                pokemonTypes: form.pokemonTypes,
              },
              "alternate",
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
