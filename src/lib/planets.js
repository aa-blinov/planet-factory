// Pure planet generation on the sphere: 3D value noise for elevation,
// moisture and clouds (no seams, no pole pinching), Voronoi tectonic
// plates with convergent-boundary mountain building in the spirit of
// RedBlobGames' planet-generation notes, latitude-plus-altitude climate,
// and Whittaker-style biomes from temperature and moisture. Everything is
// a seeded function of the parameters, so tests replay whole worlds.

export const GRID_W = 384;
export const GRID_H = 192;

export const OCEAN_PRESETS = [
  { id: 'desert', label: 'Desert world', coverage: 0.12 },
  { id: 'earthlike', label: 'Earth-like', coverage: 0.34 },
  { id: 'ocean', label: 'Ocean world', coverage: 0.58 },
  { id: 'waterworld', label: 'Waterworld', coverage: 0.85 },
];

export const TEMP_PRESETS = [
  { id: 'frozen', label: 'Frozen', equator: 0 },
  { id: 'cool', label: 'Cool', equator: 12 },
  { id: 'temperate', label: 'Temperate', equator: 24 },
  { id: 'warm', label: 'Warm', equator: 32 },
  { id: 'hot', label: 'Hot', equator: 42 },
];

export const MOISTURE_PRESETS = [
  { id: 'arid', label: 'Arid', offset: -0.22 },
  { id: 'normal', label: 'Normal', offset: 0 },
  { id: 'wet', label: 'Wet', offset: 0.2 },
];

export const TECTONICS_PRESETS = [
  { id: 'dormant', label: 'Dormant', amp: 0.05, rough: 0.25 },
  { id: 'earthlike', label: 'Earth-like', amp: 0.32, rough: 0.7 },
  { id: 'violent', label: 'Violent', amp: 0.68, rough: 1.15 },
];

export const SIZE_PRESETS = [
  { id: 'small', label: '0.7 R (small)', gravity: 0.7, freq: 1.8 },
  { id: 'earth', label: '1.0 R (Earth)', gravity: 1.0, freq: 1.55 },
  { id: 'super', label: '1.6 R (Super-Earth)', gravity: 1.6, freq: 1.3 },
];

export const ATMOSPHERE_PRESETS = [
  { id: 'oxygen', label: 'Oxygen (blue)', color: [110, 170, 255], pressure: 1.0, glow: 0.9 },
  { id: 'co2', label: 'Carbon dioxide (rusty)', color: [235, 145, 85], pressure: 4.6, glow: 1.0 },
  { id: 'methane', label: 'Methane (teal)', color: [95, 220, 185], pressure: 1.7, glow: 0.85 },
  { id: 'thin', label: 'Thin / near-vacuum', color: [190, 205, 220], pressure: 0.18, glow: 0.28 },
];

export const CLOUD_PRESETS = [
  { id: 'clear', label: 'Clear skies', coverage: 0.1 },
  { id: 'broken', label: 'Broken clouds', coverage: 0.38 },
  { id: 'overcast', label: 'Overcast', coverage: 0.68 },
];

// Detail presets trade generation cost against texel size: grid on the
// left, sphere render size on the right. Sharp is the default everywhere.
export const DETAIL_PRESETS = [
  { id: 'eco', label: 'Eco', width: 192, height: 96, sphere: 360 },
  { id: 'balanced', label: 'Balanced', width: 288, height: 144, sphere: 480 },
  { id: 'sharp', label: 'Sharp', width: 384, height: 192, sphere: 560 },
  { id: 'ultra', label: 'Ultra', width: 512, height: 256, sphere: 640 },
];

// rgb arrays (not CSS strings) so the canvas can shade and blend them.
export const BIOMES = [
  { id: 'deepOcean', name: 'Deep ocean', rgb: [16, 48, 104], water: true, habitable: false },
  { id: 'ocean', name: 'Ocean', rgb: [34, 96, 168], water: true, habitable: false },
  { id: 'seaIce', name: 'Sea ice', rgb: [205, 226, 240], water: true, habitable: false },
  { id: 'beach', name: 'Beach', rgb: [224, 202, 144], water: false, habitable: true },
  { id: 'grassland', name: 'Grassland', rgb: [118, 166, 86], water: false, habitable: true },
  { id: 'forest', name: 'Temperate forest', rgb: [64, 124, 68], water: false, habitable: true },
  { id: 'rainforest', name: 'Rainforest', rgb: [32, 104, 58], water: false, habitable: true },
  { id: 'savanna', name: 'Savanna', rgb: [188, 174, 98], water: false, habitable: true },
  { id: 'desert', name: 'Desert', rgb: [216, 178, 106], water: false, habitable: false },
  { id: 'taiga', name: 'Taiga', rgb: [90, 112, 86], water: false, habitable: false },
  { id: 'tundra', name: 'Tundra', rgb: [160, 160, 128], water: false, habitable: false },
  { id: 'rock', name: 'Rock / highland', rgb: [128, 118, 108], water: false, habitable: false },
  { id: 'snow', name: 'Snow', rgb: [238, 243, 247], water: false, habitable: false },
  { id: 'iceCap', name: 'Ice cap', rgb: [228, 240, 248], water: false, habitable: false },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Seeded 3D value noise with a shuffled permutation table. Sampling it
// along sphere directions gives seamless fields with no equirectangular
// seam and no pole pinching.
export function createNoise3D(seed) {
  const rng = mulberry32(seed);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i += 1) perm[i] = base[i & 255];
  const hash = (x, y, z) => perm[(perm[(perm[x & 255] + y) & 255] + z) & 255] / 255;
  const fade = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  return function noise(x, y, z) {
    const X = Math.floor(x);
    const Y = Math.floor(y);
    const Z = Math.floor(z);
    const xf = x - X;
    const yf = y - Y;
    const zf = z - Z;
    const u = fade(xf);
    const v = fade(yf);
    const w = fade(zf);
    const c000 = hash(X, Y, Z);
    const c100 = hash(X + 1, Y, Z);
    const c010 = hash(X, Y + 1, Z);
    const c110 = hash(X + 1, Y + 1, Z);
    const c001 = hash(X, Y, Z + 1);
    const c101 = hash(X + 1, Y, Z + 1);
    const c011 = hash(X, Y + 1, Z + 1);
    const c111 = hash(X + 1, Y + 1, Z + 1);
    const x00 = lerp(c000, c100, u);
    const x10 = lerp(c010, c110, u);
    const x01 = lerp(c001, c101, u);
    const x11 = lerp(c011, c111, u);
    const y0 = lerp(x00, x10, v);
    const y1 = lerp(x01, x11, v);
    return lerp(y0, y1, w) * 2 - 1;
  };
}

function fbm(noise, x, y, z, octaves) {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o += 1) {
    sum += amp * noise(x * freq + o * 19.19, y * freq + o * 7.31, z * freq + o * 3.77);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

function clamp(value, lo, hi) {
  return Math.min(hi, Math.max(lo, value));
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function pickPreset(list, id, fallbackIndex) {
  return list.find((p) => p.id === id) ?? list[fallbackIndex];
}

export function classifyBiome(elevRel, temp, moisture) {
  if (elevRel < 0) {
    if (temp <= -1.5) return 2; // sea ice
    return elevRel < -0.35 ? 0 : 1; // deep ocean / ocean
  }
  if (temp <= -16) return 13; // ice cap
  if (elevRel < 0.03 && temp > -2) return 3; // beach
  if (elevRel > 0.55) return temp <= 2 ? 12 : 11; // snow / rock highlands
  if (elevRel > 0.38) return temp < 0 ? 12 : 11;
  if (temp <= -8) return moisture > 0.5 ? 9 : 10; // taiga / tundra
  if (temp >= 24) {
    if (moisture < 0.3) return 8; // desert
    if (moisture < 0.5) return 7; // savanna
    return 6; // rainforest
  }
  if (temp >= 14) {
    if (moisture < 0.2) return 8;
    if (moisture < 0.45) return 4; // grassland
    return 5; // temperate forest
  }
  if (temp >= 4) {
    if (moisture < 0.25) return 4;
    return 5;
  }
  if (temp >= -2) return moisture >= 0.45 ? 9 : 10;
  return moisture > 0.5 ? 9 : 10;
}

const NAME_FIRST = ['Tha', 'Ke', 'Mir', 'Vor', 'Ae', 'Zyn', 'Or', 'Il', 'Nu', 'Sa', 'Ve', 'Kor', 'Bel', 'Dra', 'Ix', 'Om'];
const NAME_SECOND = ['las', 'por', 'ven', 'tha', 'ris', 'ion', 'os', 'une', 'ara', 'eth', 'yss', 'ora', 'ix', 'an', 'ul', 'eon'];
const NAME_SUFFIX = [' Prime', ' Major', ' Minor', ' IV', ' IX', ''];

export function planetName(seed) {
  const rng = mulberry32((seed ^ 0x51ab3) >>> 0);
  const first = NAME_FIRST[Math.floor(rng() * NAME_FIRST.length)];
  const second = NAME_SECOND[Math.floor(rng() * NAME_SECOND.length)];
  const suffix = NAME_SUFFIX[Math.floor(rng() * NAME_SUFFIX.length)];
  const letter = String.fromCharCode(65 + (Math.floor(Math.abs(seed)) % 26));
  const designation = `PF-${1000 + (Math.abs(seed) % 9000)}-${letter}${Math.floor(Math.abs(seed) / 26) % 10}`;
  return { name: `${first}${second}${suffix}`, designation };
}

export function createPlanet({
  seed = 1,
  oceanId = 'earthlike',
  tempId = 'temperate',
  moistureId = 'normal',
  tectonicsId = 'earthlike',
  sizeId = 'earth',
  atmosphereId = 'oxygen',
  cloudsId = 'broken',
  detailId = 'sharp',
} = {}) {
  const ocean = pickPreset(OCEAN_PRESETS, oceanId, 1);
  const tempPreset = pickPreset(TEMP_PRESETS, tempId, 2);
  const moisturePreset = pickPreset(MOISTURE_PRESETS, moistureId, 1);
  const tectonics = pickPreset(TECTONICS_PRESETS, tectonicsId, 1);
  const size = pickPreset(SIZE_PRESETS, sizeId, 1);
  const atmosphere = pickPreset(ATMOSPHERE_PRESETS, atmosphereId, 0);
  const clouds = pickPreset(CLOUD_PRESETS, cloudsId, 1);
  const detailPreset = pickPreset(DETAIL_PRESETS, detailId, 2);

  const rng = mulberry32(seed);
  const noise = createNoise3D((seed ^ 0x51ab) >>> 0);
  const W = detailPreset.width;
  const H = detailPreset.height;
  const count = W * H;

  // Tectonic plates: random centers on the sphere, each with an Euler
  // rotation vector. Surface velocity at a point is omega x position.
  const plateCount = size.id === 'super' ? 16 : 12;
  const plates = [];
  for (let i = 0; i < plateCount; i += 1) {
    const u = rng() * 2 - 1;
    const theta = rng() * Math.PI * 2;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    const dir = [r * Math.cos(theta), u, r * Math.sin(theta)];
    const omega = [
      (rng() - 0.5) * 2,
      (rng() - 0.5) * 2,
      (rng() - 0.5) * 2,
    ];
    const omegaLen = Math.hypot(...omega) || 1;
    const scale = (0.6 + rng() * 0.9) / omegaLen;
    plates.push({
      dir,
      omega: [omega[0] * scale, omega[1] * scale, omega[2] * scale],
      lift: (rng() - 0.5) * 0.12,
    });
  }

  const elevation = new Float32Array(count);
  const moisture = new Float32Array(count);
  const cloudsField = new Float32Array(count);
  const tempNoiseField = new Float32Array(count);
  const detailField = new Float32Array(count);
  const plateId = new Int16Array(count);
  const boundary = new Float32Array(count);
  const freq = size.freq;

  for (let iy = 0; iy < H; iy += 1) {
    const lat = (0.5 - (iy + 0.5) / H) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    for (let ix = 0; ix < W; ix += 1) {
      const lon = ((ix + 0.5) / W) * Math.PI * 2 - Math.PI;
      const dir = [cosLat * Math.cos(lon), sinLat, cosLat * Math.sin(lon)];
      const i = iy * W + ix;

      const continent = fbm(noise, dir[0] * freq + 11.3, dir[1] * freq + 7.7, dir[2] * freq + 3.1, 4);
      const detail = fbm(noise, dir[0] * freq * 2.7 + 31.7, dir[1] * freq * 2.7 + 17.9, dir[2] * freq * 2.7 + 5.3, 4);
      const rough = fbm(noise, dir[0] * freq * 6.1 + 51.1, dir[1] * freq * 6.1 + 27.3, dir[2] * freq * 6.1 + 9.4, 3);
      let elev = continent * 0.75 + detail * 0.35 + rough * 0.18 * tectonics.rough;

      // Nearest and second-nearest plate centers (max dot = min angle).
      let best = -Infinity;
      let second = -Infinity;
      let bestIdx = 0;
      let secondIdx = 1;
      for (let p = 0; p < plates.length; p += 1) {
        const d = dot(dir, plates[p].dir);
        if (d > best) {
          second = best;
          secondIdx = bestIdx;
          best = d;
          bestIdx = p;
        } else if (d > second) {
          second = d;
          secondIdx = p;
        }
      }
      plateId[i] = bestIdx;
      const gap = best - second;
      const edgeRaw = clamp(1 - gap / 0.09, 0, 1);
      const edge = edgeRaw * edgeRaw;
      boundary[i] = edge;

      const plate = plates[bestIdx];
      const other = plates[secondIdx];
      const axisRaw = [
        other.dir[0] - plate.dir[0],
        other.dir[1] - plate.dir[1],
        other.dir[2] - plate.dir[2],
      ];
      const axisLen = Math.hypot(...axisRaw) || 1;
      const axis = [axisRaw[0] / axisLen, axisRaw[1] / axisLen, axisRaw[2] / axisLen];
      const velP = cross(plate.omega, dir);
      const velQ = cross(other.omega, dir);
      const rel = [velP[0] - velQ[0], velP[1] - velQ[1], velP[2] - velQ[2]];
      const convergence = -dot(rel, axis); // > 0 plates push together
      const boundaryTerm =
        convergence > 0
          ? Math.min(1.2, convergence) * tectonics.amp * 1.5
          : convergence * tectonics.amp * 0.6;
      elev += plate.lift * (1 + tectonics.amp * 3) + edge * boundaryTerm;
      elevation[i] = elev;
      detailField[i] = rough;

      const moistureBase = fbm(noise, dir[0] * 2.3 + 71.9, dir[1] * 2.3 + 41.3, dir[2] * 2.3 + 13.7, 4) * 0.5 + 0.5;
      moisture[i] = clamp(moistureBase + moisturePreset.offset, 0, 1);
      cloudsField[i] = clamp(fbm(noise, dir[0] * 3.4 + 91.7, dir[1] * 3.4 + 57.1, dir[2] * 3.4 + 23.9, 4) * 0.5 + 0.5, 0, 1);
      tempNoiseField[i] = fbm(noise, dir[0] * 2.9 + 5.9, dir[1] * 2.9 + 97.3, dir[2] * 2.9 + 43.1, 3) * 2.5;
    }
  }

  // Sea level as an elevation quantile, so ocean coverage means what the
  // preset says instead of depending on noise luck.
  const sorted = Array.from(elevation).sort((a, b) => a - b);
  const seaLevel = sorted[Math.floor(ocean.coverage * (count - 1))];

  const temperature = new Float32Array(count);
  const biome = new Uint8Array(count);
  const biomeCounts = new Array(BIOMES.length).fill(0);
  let tempSum = 0;
  let habitableCells = 0;
  let iceCells = 0;
  let forestCells = 0;

  for (let iy = 0; iy < H; iy += 1) {
    const lat = (0.5 - (iy + 0.5) / H) * Math.PI;
    const latFactor = Math.pow(Math.cos(lat), 1.15);
    for (let ix = 0; ix < W; ix += 1) {
      const i = iy * W + ix;
      const elevRel = elevation[i] - seaLevel;
      let temp = -30 + (tempPreset.equator + 30) * latFactor + tempNoiseField[i];
      if (elevRel > 0) temp -= elevRel * 26;
      else temp += elevRel * 4;
      temp = clamp(temp, -70, 60);
      temperature[i] = temp;
      tempSum += temp;

      const b = classifyBiome(elevRel, temp, moisture[i]);
      biome[i] = b;
      biomeCounts[b] += 1;
      if (BIOMES[b].habitable) habitableCells += 1;
      if (b === 2 || b === 13) iceCells += 1;
      if (b === 5 || b === 6 || b === 9) forestCells += 1;
    }
  }

  const waterCells = biomeCounts[0] + biomeCounts[1] + biomeCounts[2];
  const { name, designation } = planetName(seed);
  const stats = {
    oceanPct: (waterCells / count) * 100,
    landPct: 100 - (waterCells / count) * 100,
    habitablePct: (habitableCells / count) * 100,
    icePct: (iceCells / count) * 100,
    forestPct: (forestCells / count) * 100,
    avgTemp: tempSum / count,
    pressureBar: Math.round(atmosphere.pressure * Math.pow(size.gravity, 0.7) * 10) / 10,
    gravity: size.gravity,
    plateCount,
  };

  return {
    width: W,
    height: H,
    seed,
    name,
    designation,
    params: { oceanId, tempId, moistureId, tectonicsId, sizeId, atmosphereId, cloudsId, detailId },
    atmosphere,
    clouds,
    detailPreset,
    elevation,
    moisture,
    temperature,
    cloudField: cloudsField,
    detail: detailField,
    biome,
    biomeCounts,
    plateId,
    boundary,
    seaLevel,
    stats,
  };
}
