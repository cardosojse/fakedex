import data from '../pokemons.json';
import type { Pokemon, Variant } from './types';

export const pokemons: Pokemon[] = data;
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const typeName = (path: string) => path.split('/').pop()!.replace('.png', '');
export const displayName = (name: string) => name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[ -])\w/g, (letter) => letter.toUpperCase()) : name;

export function variantsFor(pokemon: Pokemon): Variant[] {
  return [
    { id: 'normal', label: 'Original', image: pokemon.img },
    { id: 'shiny', label: 'Shiny', image: pokemon.shiny },
    { id: 'alternate', label: pokemon.forms?.[0]?.label ?? 'Alternate', image: pokemon.altForm },
    { id: 'alternate-shiny', label: `${pokemon.forms?.[0]?.label ?? 'Alternate'} shiny`, image: pokemon.altFormShiny ?? '' },
  ].filter((variant) => Boolean(variant.image));
}
