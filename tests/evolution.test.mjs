import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../pokemons.json', import.meta.url), 'utf8'));
const byNum = new Map(data.map((pokemon) => [pokemon.num, pokemon]));

test('evolution references use the current species names and original images', () => {
  for (const pokemon of data) {
    const ids = new Set();
    for (const stage of pokemon.evolution) {
      assert.ok(!ids.has(stage.num), `${pokemon.num}: duplicate evolution ${stage.num}`);
      ids.add(stage.num);
      const target = byNum.get(stage.num);
      assert.ok(target, `${pokemon.num}: unknown evolution ${stage.num}`);
      assert.equal(stage.name, target.name, `${pokemon.num}: stale name for ${stage.num}`);
      assert.equal(stage.img, target.img, `${pokemon.num}: stale image for ${stage.num}`);
    }
  }
});

test('evolution branches are acyclic and repeat their conditions consistently', () => {
  const conditions = new Map();
  for (const pokemon of data) {
    const stages = new Map(pokemon.evolution.map((stage) => [stage.num, stage]));
    for (const stage of pokemon.evolution) {
      if (stage.level != null) assert.ok(Number.isInteger(stage.level) && stage.level > 0, `${pokemon.num}/${stage.num}: invalid evolution level`);
      if (stage.method != null) assert.ok(typeof stage.method === 'string' && stage.method.trim(), `${pokemon.num}/${stage.num}: invalid evolution method`);
      if (stage.evolvesFrom == null) continue;
      assert.ok(stages.has(stage.evolvesFrom), `${pokemon.num}: missing ancestor ${stage.evolvesFrom}`);
      const key = `${stage.evolvesFrom}:${stage.num}`;
      const condition = { level: stage.level ?? null, method: stage.method ?? null };
      if (conditions.has(key)) assert.deepEqual(condition, conditions.get(key), `${key}: inconsistent evolution conditions`);
      conditions.set(key, condition);
      const visited = new Set([stage.num]);
      let parent = stage.evolvesFrom;
      while (parent != null) {
        assert.ok(!visited.has(parent), `${pokemon.num}: evolution cycle at ${parent}`);
        visited.add(parent);
        const ancestor = stages.get(parent);
        assert.ok(ancestor, `${pokemon.num}: missing ancestor ${parent}`);
        parent = ancestor.evolvesFrom;
      }
    }
  }
});
