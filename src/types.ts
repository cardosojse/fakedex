export interface Evolution {
  num: string;
  name: string;
  img: string;
  level?: number | null;
  method?: string | null;
  evolvesFrom?: string;
}

export interface PokemonDetails {
  name: string;
  category: string | null;
  ability: string | null;
  height: string | null;
  weight: string | null;
  description: string | null;
  pokemonTypes: string[];
}

export interface PokemonForm extends PokemonDetails {
  id: string;
  label: string;
}

export interface Pokemon extends PokemonDetails {
  num: string;
  baseFormLabel?: string;
  img: string;
  shiny: string;
  altForm: string;
  altFormShiny?: string;
  forms?: PokemonForm[];
  evolution: Evolution[];
}

export interface Variant {
  id: string;
  label: string;
  image: string;
}
