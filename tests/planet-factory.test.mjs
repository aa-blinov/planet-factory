// Unit tests for the planet model. Plain Node, no bundling:
//   node tests/planet-factory.test.mjs

import assert from 'node:assert/strict';
import {
  BIOMES,
  GRID_H,
  GRID_W,
  classifyBiome,
  createPlanet,
} from '../src/lib/planets.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

function mean(values) {
  let total = 0;
  for (let i = 0; i < values.length; i += 1) total += values[i];
  return total / values.length;
}

check('the same seed and parameters replay the same world', () => {
  const a = createPlanet({ seed: 42 });
  const b = createPlanet({ seed: 42 });
  assert.equal(a.name, b.name);
  assert.equal(a.designation, b.designation);
  assert.equal(a.biome[1234], b.biome[1234]);
  assert.equal(a.elevation[9999], b.elevation[9999]);
  assert.ok(Math.abs(a.stats.oceanPct - b.stats.oceanPct) < 1e-9);
  const other = createPlanet({ seed: 43 });
  assert.notEqual(other.biome[1234] + other.elevation[9999], a.biome[1234] + a.elevation[9999]);
});

check('ocean coverage matches the preset quantile', () => {
  const earthlike = createPlanet({ seed: 7, oceanId: 'earthlike' });
  assert.ok(Math.abs(earthlike.stats.oceanPct - 34) < 1.5, `ocean ${earthlike.stats.oceanPct.toFixed(1)}%`);
  const waterworld = createPlanet({ seed: 7, oceanId: 'waterworld' });
  assert.ok(Math.abs(waterworld.stats.oceanPct - 85) < 1.5, `ocean ${waterworld.stats.oceanPct.toFixed(1)}%`);
  const desert = createPlanet({ seed: 7, oceanId: 'desert' });
  assert.ok(Math.abs(desert.stats.oceanPct - 12) < 1.5, `ocean ${desert.stats.oceanPct.toFixed(1)}%`);
});

check('every cell has a valid biome and a plate assignment', () => {
  const world = createPlanet({ seed: 3 });
  assert.equal(world.biome.length, GRID_W * GRID_H);
  for (let i = 0; i < world.biome.length; i += 1) {
    assert.ok(world.biome[i] < BIOMES.length, `biome id ${world.biome[i]}`);
    assert.ok(world.plateId[i] >= 0 && world.plateId[i] < world.stats.plateCount, `plate ${world.plateId[i]}`);
    assert.ok(world.boundary[i] >= 0 && world.boundary[i] <= 1, `boundary ${world.boundary[i]}`);
    assert.ok(world.detail[i] >= -1.01 && world.detail[i] <= 1.01, `detail ${world.detail[i]}`);
  }
  let maxBoundary = 0;
  for (let i = 0; i < world.boundary.length; i += 1) {
    if (world.boundary[i] > maxBoundary) maxBoundary = world.boundary[i];
  }
  assert.ok(maxBoundary > 0.5, 'plate edges exist');
});

check('equator is warmer than the poles', () => {
  const world = createPlanet({ seed: 11 });
  const rowTemp = (iy) => mean(world.temperature.subarray(iy * GRID_W, (iy + 1) * GRID_W));
  const equator = (rowTemp(Math.floor(GRID_H / 2 - 2)) + rowTemp(Math.floor(GRID_H / 2 + 1))) / 2;
  const pole = (rowTemp(1) + rowTemp(GRID_H - 2)) / 2;
  assert.ok(equator > pole + 15, `equator ${equator.toFixed(1)}C vs pole ${pole.toFixed(1)}C`);
});

check('violent tectonics raise terrain versus dormant on the same seed', () => {
  const dormant = createPlanet({ seed: 21, tectonicsId: 'dormant' });
  const violent = createPlanet({ seed: 21, tectonicsId: 'violent' });
  assert.ok(mean(violent.elevation) > mean(dormant.elevation), 'convergent belts lift the mean');
  const maxOf = (arr) => arr.reduce((m, v) => Math.max(m, v), -Infinity);
  assert.ok(maxOf(violent.elevation) > maxOf(dormant.elevation), 'higher peaks');
});

check('wet worlds grow more forest than arid ones on the same seed', () => {
  const arid = createPlanet({ seed: 31, moistureId: 'arid' });
  const wet = createPlanet({ seed: 31, moistureId: 'wet' });
  assert.ok(wet.stats.forestPct > arid.stats.forestPct + 2, `forest wet ${wet.stats.forestPct.toFixed(1)}% vs arid ${arid.stats.forestPct.toFixed(1)}%`);
});

check('atmosphere changes the sky, not the geography', () => {
  const oxygen = createPlanet({ seed: 41, atmosphereId: 'oxygen' });
  const co2 = createPlanet({ seed: 41, atmosphereId: 'co2' });
  assert.equal(oxygen.elevation[4321], co2.elevation[4321]);
  assert.equal(oxygen.stats.oceanPct, co2.stats.oceanPct);
  assert.ok(co2.stats.pressureBar > oxygen.stats.pressureBar, 'CO2 preset is denser');
});

check('waterworlds have less habitable land than earthlike worlds', () => {
  const earthlike = createPlanet({ seed: 51, oceanId: 'earthlike' });
  const waterworld = createPlanet({ seed: 51, oceanId: 'waterworld' });
  assert.ok(waterworld.stats.habitablePct < earthlike.stats.habitablePct);
});

check('biome classification follows temperature and moisture rules', () => {
  assert.equal(BIOMES[classifyBiome(-0.2, 20, 0.5)].id, 'ocean');
  assert.equal(BIOMES[classifyBiome(-0.5, 20, 0.5)].id, 'deepOcean');
  assert.equal(BIOMES[classifyBiome(-0.1, -10, 0.5)].id, 'seaIce');
  assert.equal(BIOMES[classifyBiome(0.01, 25, 0.9)].id, 'beach');
  assert.equal(BIOMES[classifyBiome(0.2, 28, 0.8)].id, 'rainforest');
  assert.equal(BIOMES[classifyBiome(0.2, 28, 0.1)].id, 'desert');
  assert.equal(BIOMES[classifyBiome(0.2, 18, 0.7)].id, 'forest');
  assert.equal(BIOMES[classifyBiome(0.2, -12, 0.8)].id, 'taiga');
  assert.equal(BIOMES[classifyBiome(0.8, 10, 0.5)].id, 'rock');
  assert.equal(BIOMES[classifyBiome(0.8, -5, 0.5)].id, 'snow');
});

check('names and designations are generated from the seed', () => {
  const a = createPlanet({ seed: 777 });
  assert.ok(a.name.length > 3, a.name);
  assert.match(a.designation, /^PF-\d{4}-[A-Z]\d$/);
  const named = createPlanet({ seed: 778 });
  assert.ok(named.name !== a.name || named.designation !== a.designation);
});

check('detail presets resize the grid and sphere render', () => {
  const eco = createPlanet({ seed: 5, detailId: 'eco' });
  assert.equal(eco.width, 192);
  assert.equal(eco.height, 96);
  assert.equal(eco.biome.length, 192 * 96);
  assert.equal(eco.detailPreset.sphere, 360);
  assert.ok(Math.abs(eco.stats.oceanPct - 34) < 1.5, 'coverage quantile holds at eco size');
  const ultra = createPlanet({ seed: 5, detailId: 'ultra' });
  assert.equal(ultra.width, 512);
  assert.equal(ultra.height, 256);
  assert.equal(ultra.detailPreset.sphere, 640);
  const sharp = createPlanet({ seed: 5 });
  assert.equal(sharp.width, GRID_W);
  assert.equal(sharp.detailPreset.id, 'sharp');
});

console.log(`\nAll ${passed} checks passed.`);
