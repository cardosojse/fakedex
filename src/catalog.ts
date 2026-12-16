import data from '../pokemons.json';
import type { Pokemon, Variant } from './types';

export const pokemons: Pokemon[] = data;
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const typeName = (path: string) => path.split('/').pop()!.replace('.png', '');
export const displayName = (name: string) => name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[ -])\w/g, (letter) => letter.toUpperCase()) : name;

export function variantsFor(pokemon: Pokemon): Variant[] {
  const baseLabel = pokemon.baseFormLabel === 'Serigy Form' || pokemon.forms?.some((form) => form.isGenderVariant) ? pokemon.baseFormLabel ?? 'Original' : 'Original';
  const variants: Variant[] = [
    { id: 'normal', label: baseLabel, image: pokemon.img },
    { id: 'shiny', label: baseLabel === 'Serigy Form' ? baseLabel : baseLabel === 'Original' ? 'Shiny' : `${baseLabel} shiny`, image: pokemon.shiny },
  ];
  for (const [index, form] of (pokemon.forms ?? []).entries()) {
    const id = variantIdForForm(form.id);
    variants.push(
      { id, label: form.label, image: form.img ?? (index === 0 ? pokemon.altForm : ''), formId: form.id },
      { id: `${id}-shiny`, label: `${form.label} shiny`, image: form.shiny ?? (index === 0 ? pokemon.altFormShiny ?? '' : ''), formId: form.id },
    );
  }
  return variants.filter((variant) => Boolean(variant.image));
}

export const variantIdForForm = (formId: string) => formId === 'alternate' ? 'alternate' : `form-${formId}`;

export const appearanceLabel = (variant: Variant) => variant.label === 'Serigy Form' ? variant.label : `${variant.label} appearance`;
