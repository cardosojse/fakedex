import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));

test('forms have unique identifiers and labels within their species', () => {
  for (const pokemon of data) {
    const ids = new Set();
    const labels = new Set();
    for (const form of pokemon.forms ?? []) {
      assert.equal(typeof form.id, 'string', `${pokemon.num}: invalid form id`);
      assert.ok(form.id.trim(), `${pokemon.num}: empty form id`);
      assert.ok(!ids.has(form.id), `${pokemon.num}: duplicate form ${form.id}`);
      ids.add(form.id);
      assert.equal(typeof form.label, 'string', `${pokemon.num}/${form.id}: invalid form label`);
      assert.ok(form.label.trim(), `${pokemon.num}/${form.id}: empty form label`);
      assert.ok(!labels.has(form.label.toLowerCase()), `${pokemon.num}: duplicate form label ${form.label}`);
      labels.add(form.label.toLowerCase());
      if (form.isGenderVariant !== undefined) assert.equal(typeof form.isGenderVariant, 'boolean');
    }
    if (pokemon.baseFormLabel !== undefined) {
      assert.equal(typeof pokemon.baseFormLabel, 'string');
      assert.ok(pokemon.baseFormLabel.trim(), `${pokemon.num}: empty base form label`);
    }
  }
});
