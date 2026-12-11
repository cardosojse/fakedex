import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));
const imported = JSON.parse(readFileSync(new URL('../scripts/catalog-images.json', import.meta.url), 'utf8'));
const placeholder = 'images/pkmn-img/placeholder.png';
const byNum = (num) => data.find((pokemon) => pokemon.num === num);

test('imported images retain archive bytes and the current species number', () => {
  assert.deepEqual(imported.counts, { img: 126, shiny: 45, altForm: 2, altFormShiny: 0 });
  const selected = new Set();
  for (const entry of imported.entries) {
    assert.equal(byNum(entry.num)[entry.field], entry.path);
    const filename = entry.source.split('/').pop();
    const match = filename.match(/^(\d+)(?:_(s|e|es|se))?\.png$/i);
    assert.ok(match, entry.source);
    assert.equal(match[1].padStart(3, '0'), entry.num, 'Legacy image numbers must not be remapped');
    const expectedField = { s: 'shiny', e: 'altForm', es: 'altFormShiny', se: 'altFormShiny' }[match[2]] ?? 'img';
    assert.equal(expectedField, entry.field);
    assert.ok(!entry.source.includes('/ARTE BETA/'));
    const bytes = readFileSync(new URL('../public/' + entry.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256);
    assert.ok(!selected.has(`${entry.num}:${entry.field}`));
    selected.add(`${entry.num}:${entry.field}`);
  }
  for (const pokemon of data) {
    for (const field of ['img', 'shiny', 'altForm', 'altFormShiny']) {
      if (pokemon[field] && pokemon[field] !== placeholder) assert.ok(selected.has(`${pokemon.num}:${field}`));
    }
  }
});

test('missing and mismatched archive variants keep their placeholders', () => {
  for (const num of imported.missingOriginals) assert.equal(byNum(num).img, placeholder);
  for (const num of imported.missingShinies) assert.equal(byNum(num).shiny, placeholder);
  assert.equal(byNum('039').shiny, placeholder); // SHINY/039_s is a different species.
  assert.equal(byNum('025').shiny, placeholder); // SHINY/025_s belongs to another position.
  assert.equal(byNum('162').altForm, 'images/catalog/162_e.png');
  assert.equal(byNum('163').altForm, 'images/catalog/163_e.png');
  assert.equal(byNum('162').altFormShiny, placeholder); // 111_es is legacy numbering.
  assert.equal(byNum('163').altFormShiny, placeholder); // 112_es is legacy numbering.
  assert.equal(byNum('111').shiny, 'images/catalog/111_s.png');
  const scyther = imported.entries.find((entry) => entry.num === '111' && entry.field === 'shiny');
  assert.equal(scyther.source, 'IMAGENS INDIVIDUAIS/ARTE FINAL/111_s.png');
});
