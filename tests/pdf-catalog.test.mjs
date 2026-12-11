import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));
const source = JSON.parse(readFileSync(new URL('../scripts/catalog-source.json', import.meta.url), 'utf8'));
const byNum = (num) => data.find((pokemon) => pokemon.num === num);
const placeholder = 'images/pkmn-img/placeholder.png';

test('the PDF catalog covers the 166 positions without losing duplicate-number forms', () => {
  assert.deepEqual(data.map((pokemon) => pokemon.num), Array.from({ length: 166 }, (_, i) => String(i + 1).padStart(3, '0')));
  assert.equal(source.entries.length, 170);
  assert.equal(data.reduce((sum, pokemon) => sum + (pokemon.forms?.length ?? 0), 0), 4);
  assert.deepEqual(data.filter((pokemon) => pokemon.forms).map((pokemon) => pokemon.num), ['075', '124', '162', '163']);
  assert.equal(byNum('095').name, 'Rosagarta');
  assert.equal(byNum('096').name, 'Hesalyda');
  assert.equal(byNum('166').name, 'Wysflame');
  for (const entry of source.entries) {
    const pokemon = byNum(entry.num);
    assert.ok([pokemon.name, ...(pokemon.forms ?? []).map((form) => form.name)].includes(entry.name));
  }
});

test('images for every species, shiny, alternate and evolution use the placeholder', () => {
  for (const pokemon of data) {
    assert.equal(pokemon.img, placeholder);
    assert.equal(pokemon.shiny, placeholder);
    if (pokemon.altForm) assert.equal(pokemon.altForm, placeholder);
    if (pokemon.altFormShiny) assert.equal(pokemon.altFormShiny, placeholder);
    assert.equal(Boolean(pokemon.altForm), Boolean(pokemon.forms?.length));
    for (const stage of pokemon.evolution) assert.equal(stage.img, placeholder);
  }
});

test('PDF values retain hidden abilities, decimal measures and the 20 actual descriptions', () => {
  assert.equal(byNum('001').ability, 'Overgrow / Infiltrator (H)');
  assert.equal(byNum('027').height, '1,58 m');
  assert.equal(byNum('027').weight, '115,0 kg');
  assert.equal(byNum('144').height, '2,4 m');
  assert.equal(byNum('144').weight, '680 kg');
  assert.deepEqual(byNum('037').pokemonTypes, ['images/pkmn-type/normal.png']);
  assert.deepEqual(byNum('162').forms[0].pokemonTypes, ['images/pkmn-type/dark.png', 'images/pkmn-type/psychic.png']);
  assert.deepEqual(byNum('163').forms[0].pokemonTypes, ['images/pkmn-type/psychic.png', 'images/pkmn-type/dark.png']);
  assert.equal(data.filter((pokemon) => pokemon.description).length, 20);
  assert.match(byNum('026').description, /^Ainda não é o melhor em voar/);
  assert.match(byNum('143').description, /^Nasce com placas de ferro/);
  assert.equal(byNum('039').ability, null);
  assert.deepEqual(byNum('039').pokemonTypes, []);
  assert.equal(byNum('001').height, null);
  assert.equal(byNum('001').description, null);
  assert.equal(byNum('147').ability, null);
  for (const pokemon of data) {
    assert.ok(!pokemon.ability || !/Stats:|Moveset:|Medidas:/.test(pokemon.ability));
    assert.ok(!pokemon.description || !/FLAVOR:|Moveset:|Habilidades:|#\s*\d/.test(pokemon.description));
  }
});
