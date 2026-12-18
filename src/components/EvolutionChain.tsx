import {Fragment, useState} from "react";
import {displayName, pokemons, variantsFor, variantIdForForm} from "../catalog";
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

type Choice = {id: string; label: string};

function ChoicePicker({
  label,
  choices,
  selected,
  onChange,
}: {
  label: string;
  choices: Choice[];
  selected: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className="evolution-choice-picker">
      <label>
        <span>{label}</span>
        <select
          aria-label={label}
          value={selected}
          onChange={(event) => onChange(Number(event.target.value))}
        >
          {choices.map((choice, index) => (
            <option key={choice.id} value={index}>
              {choice.label}
            </option>
          ))}
        </select>
      </label>
      <div className="evolution-choice-navigation">
        <button
          aria-label={`Previous ${label === "Compare form" ? "form" : label.toLowerCase()}`}
          onClick={() =>
            onChange((selected - 1 + choices.length) % choices.length)
          }
        >
          ‹
        </button>
        <span role="status">
          {selected + 1} / {choices.length}
        </span>
        <button
          aria-label={`Next ${label === "Compare form" ? "form" : label.toLowerCase()}`}
          onClick={() => onChange((selected + 1) % choices.length)}
        >
          ›
        </button>
      </div>
    </div>
  );
}

export function EvolutionChain(props: Props) {
  return <EvolutionContent key={props.pokemon.num} {...props} />;
}

function EvolutionContent({pokemon, selectedVariant, onSelect}: Props) {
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
  const selectedFormId = variantsFor(base).find(
    (variant) => variant.id === selectedVariant,
  )?.formId;
  const [pathIndex, setPathIndex] = useState(() =>
    Math.max(
      0,
      chains.findIndex((chain) =>
        chain.some((stage) => stage.num === pokemon.num),
      ),
    ),
  );
  const forms = base.forms ?? [];
  const formIndex = Math.max(
    0,
    forms.findIndex((form) => form.id === selectedFormId),
  );
  const compact = chains.length > 1 || forms.length > 1;
  function card(
    entry: {num: string; name: string; img: string; pokemonTypes: string[]},
    variant = "normal",
    label?: string,
  ) {
    const current =
      entry.num === pokemon.num &&
      (selectedFormId
        ? variant === variantIdForForm(selectedFormId)
        : variant === "normal");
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
        {label && <span className="evolution-form-label">{label}</span>}
        <div className="evolution-types">
          <TypeBadges types={entry.pokemonTypes} />
        </div>
      </button>
    );
  }
  return (
    <section
      className={`evolution-section ${compact ? "compact-choices" : ""}`}
      aria-label="Evolution chain"
    >
      <div className="section-caption">
        <h2>
          Evolution{base.forms?.length && !stages.length ? " & forms" : ""}
        </h2>
      </div>
      {chains.length > 1 && (
        <ChoicePicker
          label="Evolution path"
          choices={chains.map((chain) => ({
            id: chain.at(-1)!.num,
            label: displayName(chain.at(-1)!.name),
          }))}
          selected={pathIndex}
          onChange={setPathIndex}
        />
      )}
      {stages.length > 0 && (
        <div className="evolution-list" key={pathIndex}>
          {chains[pathIndex].map((stage, index) => (
            <Fragment key={stage.num}>
              {index > 0 && <Connector stage={stage} />}
              {card(pokemons.find((entry) => entry.num === stage.num)!)}
            </Fragment>
          ))}
        </div>
      )}
      {forms.length > 1 && (
        <ChoicePicker
          label="Compare form"
          choices={forms.map((form) => ({id: form.id, label: form.label}))}
          selected={formIndex}
          onChange={(index) =>
            onSelect(base.num, variantIdForForm(forms[index].id))
          }
        />
      )}
      {forms[formIndex] &&
        (() => {
          const form = forms[formIndex];
          return (
            <div className="evolution-form-group">
              {stages.length > 0 && (
                <h3 className="evolution-form-heading">Alternate forms</h3>
              )}
              <div className="evolution-list evolution-forms">
                {card(base, "normal", base.baseFormLabel)}
                {!form.isGenderVariant && <Connector reversible />}
                {card(
                  {
                    num: base.num,
                    name: form.name,
                    img:
                      (form.img ?? (formIndex === 0 ? base.altForm : "")) ||
                      "images/pkmn-img/placeholder.png",
                    pokemonTypes: form.pokemonTypes,
                  },
                  variantIdForForm(form.id),
                  form.label,
                )}
              </div>
            </div>
          );
        })()}
    </section>
  );
}
