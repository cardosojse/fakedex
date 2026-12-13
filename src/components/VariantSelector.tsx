import {PokemonImage} from "./PokemonImage";
import {Icon, Pokeball} from "./Icon";
import type {Variant} from "../types";

export function VariantSelector({
  variants,
  selected,
  onSelect,
}: {
  variants: Variant[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="variant-bar" aria-label="Pokémon appearances">
      <Pokeball className="variant-mark" />
      <div className="variant-options flex items-center gap-2 sm:gap-4">
        {variants.map((variant) => (
          <button
            key={variant.id}
            className={`variant-button ${selected === variant.id ? "is-selected" : ""}`}
            aria-label={`${variant.label} appearance`}
            aria-pressed={selected === variant.id}
            title={variant.label}
            onClick={() => onSelect(variant.id)}
          >
            <PokemonImage path={variant.image} />
            {variant.id.includes("shiny") && (
              <Icon name="sparkle" className="variant-sparkle" />
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
