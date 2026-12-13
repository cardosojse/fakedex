import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url)));
const source = JSON.parse(readFileSync(new URL('../scripts/catalog-evolutions.json', import.meta.url)));

test('evolution conditions match the reference across every member of a chain', () => {
  for (const rule of source.entries) {
    for (const pokemon of data) {
      const stage = pokemon.evolution.find((entry) => entry.num === rule.num);
      if (!stage) continue;
      assert.equal(stage.evolvesFrom, rule.evolvesFrom);
      assert.equal(stage.level ?? null, rule.level);
      assert.equal(stage.method ?? null, rule.method);
    }
  }
  const stage = (owner, num) => data.find((p) => p.num === owner).evolution.find((p) => p.num === num);
  assert.equal(stage('001', '002').level, 14);
  assert.equal(stage('028', '030').evolvesFrom, '028');
  assert.equal(stage('065', '067').evolvesFrom, '065');
  assert.equal(stage('117', '119').evolvesFrom, '117');
  assert.equal(stage('117', '120').evolvesFrom, '119');
  assert.equal(stage('059', '060').level, 25);
  assert.equal(stage('069', '070').level, 42);
  assert.equal(stage('057', '058').level, 30);
  assert.equal(stage('099', '100').method, 'Honey');
  assert.equal(stage('123', '125').method, 'Peat Block');
  for (const pokemon of data) {
    for (const stage of pokemon.evolution) {
      const visited = new Set([stage.num]);
      let parent = stage.evolvesFrom;
      while (parent) {
        assert.ok(!visited.has(parent), `Evolution cycle at ${parent}`);
        visited.add(parent);
        const previous = pokemon.evolution.find((entry) => entry.num === parent);
        assert.ok(previous, `Missing ancestor ${parent}`);
        parent = previous.evolvesFrom;
      }
    }
  }
});
