import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pokemons = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));
const root = new URL('../public/', import.meta.url);

test('the complete catalog has unique species numbers and valid evolution references', () => {
  assert.equal(pokemons.length, 166);
  const ids = new Set(pokemons.map((pokemon) => pokemon.num));
  assert.equal(ids.size, pokemons.length);
  for (const pokemon of pokemons) {
    assert.match(pokemon.num, /^\d{3}$/);
    assert.ok(pokemon.name);
    assert.ok(Array.isArray(pokemon.evolution));
    assert.ok(pokemon.pokemonTypes.length <= 2);
    for (const stage of pokemon.evolution) {
      assert.ok(ids.has(stage.num), `Unknown evolution ${stage.num}`);
      const target = pokemons.find((entry) => entry.num === stage.num);
      assert.equal(stage.name, target.name);
      assert.equal(stage.img, target.img);
    }
  }
});

test('all original, shiny, alternate, type and evolution images exist locally', () => {
  for (const pokemon of pokemons) {
    for (const field of ['img', 'shiny']) {
      if (field === 'shiny' && pokemon[field] === '') continue;
      assert.match(pokemon[field], /^images\/.+\.png$/, `${pokemon.num}: invalid ${field} path`);
    }
    const paths = [pokemon.img, pokemon.shiny, pokemon.altForm, pokemon.altFormShiny, ...pokemon.pokemonTypes, ...pokemon.evolution.map((stage) => stage.img)].filter(Boolean);
    for (const path of paths) assert.ok(existsSync(fileURLToPath(new URL(path, root))), `${pokemon.num}: missing ${path}`);
  }
});
