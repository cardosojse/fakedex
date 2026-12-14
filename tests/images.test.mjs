import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));
const publicRoot = new URL('../public/', import.meta.url);
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

test('every image referenced by the catalog is a local PNG file', () => {
  const checked = new Set();
  const checkImage = (value, label, optional = false) => {
    if (optional && (value === undefined || value === '')) return;
    assert.equal(typeof value, 'string', `${label}: invalid image path`);
    assert.match(value, /^images\/.+\.png$/, `${label}: invalid image path ${value}`);
    const url = new URL(value, publicRoot);
    assert.ok(url.href.startsWith(publicRoot.href), `${label}: image is outside public/`);
    if (checked.has(url.href)) return;
    assert.ok(statSync(url).isFile(), `${label}: image is not a file`);
    const bytes = readFileSync(url);
    assert.ok(bytes.length >= 24 && bytes.subarray(0, 8).equals(pngSignature), `${label}: invalid PNG ${value}`);
    assert.ok(bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0, `${label}: empty PNG dimensions`);
    checked.add(url.href);
  };
  for (const pokemon of data) {
    checkImage(pokemon.img, `${pokemon.num}/img`);
    for (const field of ['shiny', 'altForm', 'altFormShiny']) checkImage(pokemon[field], `${pokemon.num}/${field}`, true);
    for (const type of pokemon.pokemonTypes) checkImage(type, `${pokemon.num}/type`);
    for (const stage of pokemon.evolution) checkImage(stage.img, `${pokemon.num}/evolution/${stage.num}`);
    for (const form of pokemon.forms ?? []) {
      for (const field of ['img', 'shiny']) checkImage(form[field], `${pokemon.num}/${form.id}/${field}`, true);
      for (const type of form.pokemonTypes) checkImage(type, `${pokemon.num}/${form.id}/type`);
    }
  }
});
