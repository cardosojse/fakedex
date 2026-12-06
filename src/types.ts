export const pokemonTypes = [
  'NORMAL', 'FIRE', 'WATER', 'ELECTRIC', 'GRASS', 'ICE', 'FIGHTING', 'POISON', 'GROUND',
  'FLYING', 'PSYCHIC', 'BUG', 'ROCK', 'GHOST', 'DRAGON', 'DARK', 'STEEL', 'FAIRY',
] as const;

export type PokemonType = typeof pokemonTypes[number];

export interface Pokemon {
  number: number;
  name: string;
  description: string | null;
  category: string;
  ability: string;
  heightMeters: number | null;
  weightKg: number | null;
  image: string;
  shinyImage: string | null;
  alternateImage: string | null;
  alternateShinyImage: string | null;
  types: PokemonType[];
  evolutions: number[];
}

export interface PokemonPage {
  items: Pokemon[];
  total: number;
  page: number;
  size: number;
}
