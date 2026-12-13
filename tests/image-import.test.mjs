import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));
const imported = JSON.parse(readFileSync(new URL('../scripts/catalog-images.json', import.meta.url), 'utf8'));
const placeholder = 'images/pkmn-img/placeholder.png';
const byNum = (num) => data.find((pokemon) => pokemon.num === num);

test('imported images retain archive bytes and the current species number', () => {
  assert.deepEqual(imported.counts, { img: 134, shiny: 113, altForm: 2, altFormShiny: 2 });
  const selected = new Set();
  for (const entry of imported.entries) {
    assert.equal(byNum(entry.num)[entry.field], entry.path);
    const filename = entry.source.split('/').pop();
    const match = filename.match(/^(\d+)(?:_(s|e|es|se|e_s))?\.png$/i);
    assert.ok(match, entry.source);
    assert.equal(match[1].padStart(3, '0'), entry.num, 'Legacy image numbers must not be remapped');
    const expectedField = { s: 'shiny', e: 'altForm', es: 'altFormShiny', se: 'altFormShiny', e_s: 'altFormShiny' }[match[2]] ?? 'img';
    assert.equal(expectedField, entry.field);
    assert.ok(entry.delivery ? imported.deliveries.includes(entry.delivery) : imported.archives.includes(entry.archive));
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
  for (const num of imported.unavailableShinies) {
    assert.equal(byNum(num).shiny, '');
    assert.ok(!imported.entries.some((entry) => entry.num === num && entry.field === 'shiny'));
  }
  assert.ok(imported.unavailableShinies.includes('077'));
  assert.equal(byNum('039').shiny, placeholder); // SHINY/039_s is a different species.
  assert.equal(byNum('025').shiny, placeholder); // SHINY/025_s belongs to another position.
  assert.equal(byNum('162').altForm, 'images/catalog/162_e.png');
  assert.equal(byNum('163').altForm, 'images/catalog/163_e.png');
  assert.equal(byNum('162').altFormShiny, 'images/catalog/162_es.png');
  assert.equal(byNum('163').altFormShiny, 'images/catalog/163_es.png');
  assert.equal(byNum('111').shiny, 'images/catalog/111_s.png');
  const scyther = imported.entries.find((entry) => entry.num === '111' && entry.field === 'shiny');
  assert.equal(scyther.source, 'IMAGENS INDIVIDUAIS/ARTE FINAL/111_s.png');
});

test('corrected archives supply newly numbered shinies and replace updated artwork', () => {
  for (const num of ['019', '095', '098', '162', '163', '165']) {
    assert.equal(byNum(num).shiny, `images/catalog/${num}_s.png`);
  }
  for (const num of ['077', '098', '120', '141', '165']) {
    assert.equal(byNum(num).img, `images/catalog/${num}.png`);
    const entry = imported.entries.find((entry) => entry.num === num && entry.field === 'img');
    assert.equal(entry.archive, ['120', '141'].includes(num) ? 'drive-download-20261213T131753Z-1-001.zip' : 'drive-download-20261211T234102Z-1-001.zip');
  }
  const normalized = imported.entries.find((entry) => entry.num === '019' && entry.field === 'shiny');
  assert.equal(normalized.source, 'SHINY/19_s.png');
  assert.equal(normalized.archive, 'SHINY-20261211T234040Z-1-001.zip');
});
