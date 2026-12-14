import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));

test('the catalog has unique, ordered species numbers and complete data fields', () => {
  assert.ok(Array.isArray(data) && data.length > 0);
  const ids = new Set();
  let previous = 0;
  for (const pokemon of data) {
    assert.match(pokemon.num, /^\d{3}$/, 'Invalid species number');
    assert.ok(!ids.has(pokemon.num), `Duplicate species ${pokemon.num}`);
    assert.ok(Number(pokemon.num) > previous, `Species ${pokemon.num} is out of order`);
    ids.add(pokemon.num);
    previous = Number(pokemon.num);
    assert.ok(Array.isArray(pokemon.evolution), `${pokemon.num}: missing evolution list`);
    assert.ok(pokemon.forms === undefined || Array.isArray(pokemon.forms), `${pokemon.num}: invalid forms list`);
  }
});

test('species and forms have valid names, optional details and type lists', () => {
  for (const pokemon of data) {
    for (const entry of [pokemon, ...(pokemon.forms ?? [])]) {
      const label = `${pokemon.num}${entry.id ? `/${entry.id}` : ''}`;
      assert.equal(typeof entry.name, 'string', `${label}: invalid name`);
      assert.ok(entry.name.trim(), `${label}: empty name`);
      for (const field of ['category', 'ability', 'height', 'weight', 'description']) {
        assert.ok(entry[field] === null || (typeof entry[field] === 'string' && entry[field].trim()), `${label}: ${field} must be text or null`);
      }
      for (const [field, unit] of [['height', 'm'], ['weight', 'kg']]) {
        if (entry[field] !== null) {
          assert.match(entry[field], new RegExp(`^\\d+(?:[.,]\\d+)? ${unit}$`), `${label}: invalid ${field} unit`);
          assert.ok(Number(entry[field].split(' ')[0].replace(',', '.')) > 0, `${label}: ${field} must be positive`);
        }
      }
      assert.ok(Array.isArray(entry.pokemonTypes), `${label}: invalid types`);
      assert.ok(entry.pokemonTypes.length <= 2, `${label}: more than two types`);
      assert.equal(new Set(entry.pokemonTypes).size, entry.pokemonTypes.length, `${label}: duplicate types`);
      for (const type of entry.pokemonTypes) assert.match(type, /^images\/pkmn-type\/[a-z]+\.png$/, `${label}: invalid type image`);
    }
  }
});
