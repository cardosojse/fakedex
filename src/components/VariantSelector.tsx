import {PokemonImage} from "./PokemonImage";
import {Icon, Pokeball} from "./Icon";
import type {Variant} from "../types";
import {appearanceLabel} from "../catalog";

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
      <div className="variant-controls">
        {variants.length > 4 && <label className="appearance-picker">
          <span>Appearance</span>
          <select aria-label="Choose appearance" value={selected} onChange={(event) => onSelect(event.target.value)}>
            {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.label}</option>)}
          </select>
        </label>}
        <div className="variant-options flex items-center gap-2 sm:gap-4">
        {variants.map((variant) => (
          <button
            key={variant.id}
            className={`variant-button ${selected === variant.id ? "is-selected" : ""}`}
            aria-label={appearanceLabel(variant)}
            aria-description={variant.label === "Serigy Form" ? (variant.id === "shiny" ? "Shiny" : "Normal") : undefined}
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
      </div>
    </nav>
  );
}
