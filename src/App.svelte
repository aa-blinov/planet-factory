<script>
  import { Badge, Button, SelectField, Toaster, toast } from '@monos/ui';
  import { Dices, Globe, Moon, Pause, Play, Sun } from 'lucide-svelte';
  import { onDestroy, onMount } from 'svelte';
  import {
    ATMOSPHERE_PRESETS,
    BIOMES,
    CLOUD_PRESETS,
    DETAIL_PRESETS,
    MOISTURE_PRESETS,
    OCEAN_PRESETS,
    SIZE_PRESETS,
    TECTONICS_PRESETS,
    TEMP_PRESETS,
    createPlanet,
    mulberry32,
  } from './lib/planets.js';

  const MODE_KEY = 'planet-factory:mode';
  const SETTINGS_KEY = 'planet-factory:settings-v1';
  const SUN_DIR = [-0.52, 0.42, 0.74];
  const HALF_DIR = [-0.27, 0.22, 0.94];

  let mode = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-mode') || 'dark' : 'dark';

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  const saved = typeof localStorage !== 'undefined' ? loadSettings() : null;
  let seed = Number.isFinite(saved?.seed) ? saved.seed : 20261212;
  let oceanId = saved?.oceanId ?? 'earthlike';
  let tempId = saved?.tempId ?? 'temperate';
  let moistureId = saved?.moistureId ?? 'normal';
  let tectonicsId = saved?.tectonicsId ?? 'earthlike';
  let sizeId = saved?.sizeId ?? 'earth';
  let atmosphereId = saved?.atmosphereId ?? 'oxygen';
  let cloudsId = saved?.cloudsId ?? 'broken';
  let detailId = saved?.detailId ?? 'sharp';
  let detailIndex = DETAIL_PRESETS.findIndex((p) => p.id === detailId);
  if (detailIndex < 0) {
    detailIndex = 2;
    detailId = 'sharp';
  }
  let viewMode = saved?.viewMode ?? 'sphere';
  let spin = saved?.spin ?? '0.14';
  let showClouds = saved?.showClouds !== false;
  let playing = true;

  function currentParams() {
    return { seed, oceanId, tempId, moistureId, tectonicsId, sizeId, atmosphereId, cloudsId, detailId };
  }

  let world = createPlanet(currentParams());
  let needsDraw = true;
  let rotation = 0.7;
  let cloudDrift = 0;

  const oceanOptions = OCEAN_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const tempOptions = TEMP_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const moistureOptions = MOISTURE_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const tectonicsOptions = TECTONICS_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const sizeOptions = SIZE_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const atmosphereOptions = ATMOSPHERE_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const cloudsOptions = CLOUD_PRESETS.map((p) => ({ value: p.id, label: p.label }));
  const spinOptions = [
    { value: '0.04', label: 'Slow spin' },
    { value: '0.14', label: 'Normal spin' },
    { value: '0.35', label: 'Fast spin' },
  ];

  $: currentDetail =
    DETAIL_PRESETS[Math.min(DETAIL_PRESETS.length - 1, Math.max(0, detailIndex))] ?? DETAIL_PRESETS[2];

  function persistSettings() {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ seed, oceanId, tempId, moistureId, tectonicsId, sizeId, atmosphereId, cloudsId, detailId, viewMode, spin, showClouds }),
      );
    } catch {
      // Storage blocked: settings simply last for this visit only.
    }
  }

  // --- Textures ---------------------------------------------------------

  let canvasEl = null;
  let surfaceCanvas = null;
  let surfaceData = null;
  let platesCanvas = null;

  const SHALLOW = [52, 130, 190];
  const DEEP = [14, 44, 96];

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function buildSurfaceTexture(target) {
    const c = document.createElement('canvas');
    c.width = world.width;
    c.height = world.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(world.width, world.height);
    const data = image.data;
    for (let i = 0; i < target.biome.length; i += 1) {
      const biome = BIOMES[target.biome[i]];
      let [r, g, b] = biome.rgb;
      const elevRel = target.elevation[i] - target.seaLevel;
      const det = target.detail ? target.detail[i] : 0;
      if (biome.water && biome.id !== 'seaIce') {
        const t = Math.min(1, Math.max(0, -elevRel / 0.5));
        r = mix(SHALLOW[0], DEEP[0], t);
        g = mix(SHALLOW[1], DEEP[1], t);
        b = mix(SHALLOW[2], DEEP[2], t);
        const wf = 1 + det * 0.05;
        r *= wf;
        g *= wf;
        b *= wf;
      } else if (!biome.water) {
        // Flat biome fills look wrong at this zoom, so shade each texel by
        // the stored detail noise, altitude, dryness and cold instead.
        const f = 0.94 + det * 0.09 + Math.min(0.3, Math.max(0, elevRel) * 0.45);
        r *= f;
        g *= f;
        b *= f;
        const dry = Math.max(0, 0.45 - target.moisture[i]) / 0.45;
        if (
          dry > 0 &&
          (biome.id === 'grassland' || biome.id === 'forest' || biome.id === 'rainforest' || biome.id === 'taiga' || biome.id === 'savanna')
        ) {
          const t = dry * 0.28;
          r = mix(r, 198, t);
          g = mix(g, 182, t);
          b = mix(b, 120, t);
        }
        const cold = Math.min(0.5, Math.max(0, (2 - target.temperature[i]) / 12));
        if (cold > 0 && biome.id !== 'snow' && biome.id !== 'iceCap') {
          const t = cold * 0.35;
          r = mix(r, 140, t);
          g = mix(g, 145, t);
          b = mix(b, 135, t);
        }
      }
      const p = i * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    surfaceCanvas = c;
    surfaceData = data;
  }

  function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];
    return rgb.map((v) => Math.round((v + m) * 255));
  }

  function buildPlatesTexture(target) {
    const c = document.createElement('canvas');
    c.width = world.width;
    c.height = world.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(world.width, world.height);
    const data = image.data;
    const palette = [];
    for (let i = 0; i < 24; i += 1) palette.push(hslToRgb((i * 137.5) % 360, 0.38, 0.44));
    for (let i = 0; i < target.plateId.length; i += 1) {
      const p = i * 4;
      if (target.boundary[i] > 0.62) {
        data[p] = 18;
        data[p + 1] = 14;
        data[p + 2] = 10;
      } else {
        const [r, g, b] = palette[target.plateId[i] % palette.length];
        const shade = 1 - target.boundary[i] * 0.25;
        data[p] = r * shade;
        data[p + 1] = g * shade;
        data[p + 2] = b * shade;
      }
      data[p + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    platesCanvas = c;
  }

  function rebuildTextures() {
    buildSurfaceTexture(world);
    buildPlatesTexture(world);
    needsDraw = true;
  }
  rebuildTextures();

  function rebuild() {
    world = createPlanet(currentParams());
    rebuildTextures();
    persistSettings();
  }

  function newPlanet() {
    seed = Math.floor(Math.random() * 1e9);
    rebuild();
    toast({ title: world.name, description: `${world.designation} has entered orbit.`, duration: 2200 });
  }

  function onParamChange() {
    rebuild();
  }

  // --- Rendering --------------------------------------------------------

  function sampleIndex(lon, lat) {
    let u = ((lon + Math.PI) / (Math.PI * 2)) * world.width;
    u = ((u % world.width) + world.width) % world.width;
    const v = Math.floor((0.5 - lat / Math.PI) * world.height);
    const vv = Math.min(world.height - 1, Math.max(0, v));
    return vv * world.width + Math.floor(u);
  }

  // Bilinear sampling keeps coastlines smooth on the sphere instead of
  // showing the raw simulation texels as blocks. Longitude wraps, latitude
  // clamps at the poles.
  function sampleFieldBilinear(field, lon, lat) {
    const cu = ((lon + Math.PI) / (Math.PI * 2)) * world.width - 0.5;
    const x0raw = Math.floor(cu);
    const fx = cu - x0raw;
    const x0 = ((x0raw % world.width) + world.width) % world.width;
    const x1 = (x0 + 1) % world.width;
    const cv = (0.5 - lat / Math.PI) * world.height - 0.5;
    const y0raw = Math.floor(cv);
    const fy = cv - y0raw;
    const y0 = Math.min(world.height - 1, Math.max(0, y0raw));
    const y1 = Math.min(world.height - 1, Math.max(0, y0raw + 1));
    const a = field[y0 * world.width + x0];
    const b = field[y0 * world.width + x1];
    const c = field[y1 * world.width + x0];
    const d = field[y1 * world.width + x1];
    return mix(mix(a, b, fx), mix(c, d, fx), fy);
  }

  function sampleSurfaceBilinear(lon, lat) {
    const cu = ((lon + Math.PI) / (Math.PI * 2)) * world.width - 0.5;
    const x0raw = Math.floor(cu);
    const fx = cu - x0raw;
    const x0 = ((x0raw % world.width) + world.width) % world.width;
    const x1 = (x0 + 1) % world.width;
    const cv = (0.5 - lat / Math.PI) * world.height - 0.5;
    const y0raw = Math.floor(cv);
    const fy = cv - y0raw;
    const y0 = Math.min(world.height - 1, Math.max(0, y0raw));
    const y1 = Math.min(world.height - 1, Math.max(0, y0raw + 1));
    const corners = [
      (y0 * world.width + x0) * 4,
      (y0 * world.width + x1) * 4,
      (y1 * world.width + x0) * 4,
      (y1 * world.width + x1) * 4,
    ];
    const out = [0, 0, 0];
    for (let ch = 0; ch < 3; ch += 1) {
      const top = mix(surfaceData[corners[0] + ch], surfaceData[corners[1] + ch], fx);
      const bottom = mix(surfaceData[corners[2] + ch], surfaceData[corners[3] + ch], fx);
      out[ch] = mix(top, bottom, fy);
    }
    return out;
  }

  function drawSphere(ctx) {
    const size = world.detailPreset.sphere;
    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.42;
    const atm = world.atmosphere;
    const [ar, ag, ab] = atm.color;

    ctx.clearRect(0, 0, size, size);

    // Starfield, fixed per frame by a constant seed.
    const starRng = mulberry32(1234);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 110; i += 1) {
      const sx = starRng() * size;
      const sy = starRng() * size;
      const dist = Math.hypot(sx - cx, sy - cy);
      if (dist < R * 1.02) continue;
      ctx.globalAlpha = 0.15 + starRng() * 0.6;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.6 + starRng() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Atmosphere halo.
    const halo = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.24);
    halo.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${0.34 * atm.glow})`);
    halo.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.24, 0, Math.PI * 2);
    ctx.fill();

    const image = ctx.createImageData(size, size);
    const data = image.data;
    const coverage = world.clouds.coverage;
    const cloudThreshold = 1 - coverage;
    const sunLen = Math.hypot(...SUN_DIR);
    const sun = SUN_DIR.map((v) => v / sunLen);
    const halfLen = Math.hypot(...HALF_DIR);
    const half = HALF_DIR.map((v) => v / halfLen);

    for (let py = 0; py < size; py += 1) {
      const nyDown = (py - cy) / R;
      if (nyDown < -1 || nyDown > 1) continue;
      const ny = -nyDown;
      const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
      for (let px = 0; px < size; px += 1) {
        const nx = (px - cx) / R;
        const r2 = nx * nx + nyDown * nyDown;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const lon = Math.atan2(nx, nz) + rotation;
        const idx = sampleIndex(lon, lat);
        const rgb = sampleSurfaceBilinear(lon, lat);
        let r = rgb[0];
        let g = rgb[1];
        let b = rgb[2];

        const n = nx * sun[0] + ny * sun[1] + nz * sun[2];
        const diff = Math.max(0, n);
        const shade = Math.min(1.06, 0.2 + 0.88 * Math.pow(diff, 0.85));
        r *= shade;
        g *= shade;
        b *= shade;

        const biome = BIOMES[world.biome[idx]];
        if (biome.water && biome.id !== 'seaIce') {
          const spec = Math.pow(Math.max(0, nx * half[0] + ny * half[1] + nz * half[2]), 60) * 0.55 * diff;
          r += 255 * spec;
          g += 250 * spec;
          b += 235 * spec;
        }

        if (showClouds) {
          const cv = sampleFieldBilinear(world.cloudField, lon + cloudDrift, lat);
          const ca = Math.min(1, Math.max(0, (cv - cloudThreshold) / 0.3)) * 0.85;
          if (ca > 0) {
            const shadowed = 1 - ca * 0.35;
            r = r * shadowed * (1 - ca) + 248 * ca * (0.35 + 0.65 * shade);
            g = g * shadowed * (1 - ca) + 250 * ca * (0.35 + 0.65 * shade);
            b = b * shadowed * (1 - ca) + 252 * ca * (0.35 + 0.65 * shade);
          }
        }

        const fresnel = Math.pow(1 - nz, 3) * atm.glow;
        r += ar * fresnel * 0.45;
        g += ag * fresnel * 0.45;
        b += ab * fresnel * 0.45;

        const p = (py * size + px) * 4;
        data[p] = Math.min(255, r);
        data[p + 1] = Math.min(255, g);
        data[p + 2] = Math.min(255, b);
        data[p + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function drawFlat(ctx, cssW, cssH) {
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.imageSmoothingEnabled = true;
    const texture = viewMode === 'plates' ? platesCanvas : surfaceCanvas;
    if (texture) ctx.drawImage(texture, 0, 0, cssW, cssH);
  }

  function draw() {
    if (!canvasEl) return;
    const sphere = viewMode === 'sphere';
    const wantW = sphere ? world.detailPreset.sphere : world.width * 2;
    const wantH = sphere ? world.detailPreset.sphere : world.height * 2;
    if (canvasEl.width !== wantW || canvasEl.height !== wantH) {
      canvasEl.width = wantW;
      canvasEl.height = wantH;
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    if (sphere) drawSphere(ctx);
    else drawFlat(ctx, wantW, wantH);
    needsDraw = false;
  }

  // --- Animation loop ---------------------------------------------------

  let rafId = null;
  let lastTs = 0;

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    if (playing && viewMode === 'sphere') {
      const spinRad = Number(spin);
      rotation += dt * spinRad;
      cloudDrift += dt * spinRad * 1.35;
      draw();
    } else if (needsDraw) {
      draw();
    }
  }

  onMount(() => {
    rafId = requestAnimationFrame(frame);
  });
  onDestroy(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });

  function setViewMode(next) {
    viewMode = next;
    needsDraw = true;
    persistSettings();
    draw();
  }

  function togglePlaying() {
    playing = !playing;
    if (playing) draw();
  }

  function toggleClouds() {
    showClouds = !showClouds;
    needsDraw = true;
    persistSettings();
    draw();
  }

  function onSpinChange() {
    persistSettings();
    needsDraw = true;
  }

  // Rebuild on release, not on every drag tick: generation is fast, but
  // rebuilding mid-drag would churn the canvas under the user's finger.
  // Read the bound index directly so the handler never lags a flush behind.
  function onDetailChange() {
    const clamped = Math.min(DETAIL_PRESETS.length - 1, Math.max(0, Math.round(Number(detailIndex))));
    detailIndex = clamped;
    detailId = DETAIL_PRESETS[clamped].id;
    rebuild();
  }

  function toggleMode() {
    mode = mode === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-mode', mode);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }

  $: stats = world.stats;
  $: biomeLegend = BIOMES.map((biome, i) => ({
    biome,
    pct: (world.biomeCounts[i] / (world.width * world.height)) * 100,
  }))
    .filter((entry) => entry.pct > 0.4)
    .sort((a, b) => b.pct - a.pct);
  $: dominantLand = (() => {
    let best = null;
    BIOMES.forEach((biome, i) => {
      if (biome.water) return;
      if (!best || world.biomeCounts[i] > best.count) best = { name: biome.name, count: world.biomeCounts[i] };
    });
    return best ? best.name : 'Ocean';
  })();
  $: classification =
    stats.oceanPct > 70
      ? 'Ocean world'
      : `${dominantLand} world`;
</script>

<div class="flex min-h-screen flex-col bg-canvas font-mono text-ink">
  <header class="border-b border-line bg-canvas px-3 py-2.5 sm:px-5">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2.5">
        <Globe class="h-4 w-4 shrink-0" />
        <span class="text-sm font-semibold sm:text-base">planet-factory</span>
        <span class="hidden text-xs text-ink-faint md:inline">| Roll a world. Read its climate.</span>
      </div>
      <Button variant="secondary" size="sm" class="px-2" on:click={toggleMode} aria-label="Toggle color mode" title="Toggle light / dark">
        {#if mode === 'light'}
          <Moon class="h-3.5 w-3.5" />
        {:else}
          <Sun class="h-3.5 w-3.5" />
        {/if}
      </Button>
    </div>
  </header>

  <main class="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 px-3 py-4 sm:px-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
    <div class="contents lg:flex lg:col-start-1 lg:row-start-1 lg:flex-col lg:gap-4">
      <section class="order-1 rounded-ui border border-line bg-surface p-3.5 lg:order-none" aria-label="View controls">
        <h2 class="mb-2.5 text-xs font-semibold uppercase tracking-wider">View</h2>
        <div class="flex gap-1.5" role="group" aria-label="View mode">
          <Button variant={viewMode === 'sphere' ? 'primary' : 'secondary'} size="sm" class="min-h-10 flex-1 px-2" aria-pressed={viewMode === 'sphere'} on:click={() => setViewMode('sphere')}>
            <span>Sphere</span>
          </Button>
          <Button variant={viewMode === 'map' ? 'primary' : 'secondary'} size="sm" class="min-h-10 flex-1 px-2" aria-pressed={viewMode === 'map'} on:click={() => setViewMode('map')}>
            <span>Map</span>
          </Button>
          <Button variant={viewMode === 'plates' ? 'primary' : 'secondary'} size="sm" class="min-h-10 flex-1 px-2" aria-pressed={viewMode === 'plates'} on:click={() => setViewMode('plates')}>
            <span>Plates</span>
          </Button>
        </div>
        <Button variant="primary" size="sm" full class="mt-2.5 min-h-10" on:click={togglePlaying}>
          {#if playing}
            <Pause class="h-3.5 w-3.5" />
            <span>Hold the planet still</span>
          {:else}
            <Play class="h-3.5 w-3.5" />
            <span>Resume rotation</span>
          {/if}
        </Button>
        <div class="mt-2.5">
          <SelectField label="Spin" variant="boxed" size="sm" options={spinOptions} bind:value={spin} on:change={onSpinChange} />
        </div>
        <div class="mt-3">
          <div class="mb-1 flex items-baseline justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider">Detail</span>
            <span class="text-xs text-ink-faint tabular-nums">{currentDetail.label} · {currentDetail.width}×{currentDetail.height} · sphere {currentDetail.sphere}px</span>
          </div>
          <input
            type="range"
            min="0"
            max={DETAIL_PRESETS.length - 1}
            step="1"
            bind:value={detailIndex}
            on:change={onDetailChange}
            class="w-full accent-[#fabd2f]"
            aria-label="Generation detail level"
          />
          <div class="mt-0.5 flex justify-between text-[10px] uppercase tracking-wide text-ink-faint">
            <span>Eco</span>
            <span>Balanced</span>
            <span>Sharp</span>
            <span>Ultra</span>
          </div>
        </div>
        <Button variant="secondary" size="sm" full class="mt-2.5 min-h-9" aria-pressed={showClouds} on:click={toggleClouds}>
          <span>{showClouds ? 'Clouds: visible' : 'Clouds: hidden'}</span>
        </Button>
        <p class="mt-2 text-xs leading-relaxed text-ink-faint">
          Plates view outlines the twelve to sixteen crust plates in black; the mountain belts along their converging edges are where the violent settings earn their name.
        </p>
      </section>

      <section class="order-3 rounded-ui border border-line bg-surface p-3.5 lg:order-none" aria-label="World parameters">
        <h2 class="mb-2.5 text-xs font-semibold uppercase tracking-wider">World</h2>
        <div class="space-y-2.5">
          <SelectField label="Ocean coverage" variant="boxed" size="sm" options={oceanOptions} bind:value={oceanId} on:change={onParamChange} />
          <SelectField label="Climate" variant="boxed" size="sm" options={tempOptions} bind:value={tempId} on:change={onParamChange} />
          <SelectField label="Rainfall" variant="boxed" size="sm" options={moistureOptions} bind:value={moistureId} on:change={onParamChange} />
          <SelectField label="Tectonics" variant="boxed" size="sm" options={tectonicsOptions} bind:value={tectonicsId} on:change={onParamChange} />
          <SelectField label="Planet size" variant="boxed" size="sm" options={sizeOptions} bind:value={sizeId} on:change={onParamChange} />
          <SelectField label="Atmosphere" variant="boxed" size="sm" options={atmosphereOptions} bind:value={atmosphereId} on:change={onParamChange} />
          <SelectField label="Clouds" variant="boxed" size="sm" options={cloudsOptions} bind:value={cloudsId} on:change={onParamChange} />
        </div>
        <Button variant="primary" size="sm" full class="mt-3 min-h-10" on:click={newPlanet}>
          <Dices class="h-3.5 w-3.5" />
          <span>Roll a new planet</span>
        </Button>
        <p class="mt-2 text-xs leading-relaxed text-ink-faint tabular-nums">
          Seed <strong class="text-ink">{seed}</strong> · same seed and settings always rebuild the same world.
        </p>
      </section>
    </div>

    <div class="contents lg:flex lg:col-start-2 lg:row-start-1 lg:flex-col lg:gap-4">
      <section class="order-2 rounded-ui border border-line bg-surface p-3.5 lg:order-none" aria-label="Planet view">
        <div class="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div class="min-w-0">
            <h2 class="truncate text-lg font-bold">{world.name}</h2>
            <p class="text-xs text-ink-faint tabular-nums">{world.designation} · {classification}</p>
          </div>
          <Badge tone="accent">{world.atmosphere.label.split(' (')[0]} atmosphere</Badge>
        </div>

        <div class="mb-3 grid grid-cols-3 gap-1.5 text-center md:grid-cols-6">
          <div class="rounded-ui border border-line bg-canvas px-2 py-1.5">
            <div class="text-sm font-bold tabular-nums">{stats.oceanPct.toFixed(0)}%</div>
            <div class="text-[10px] uppercase tracking-wide text-ink-faint">ocean</div>
          </div>
          <div class="rounded-ui border border-line bg-canvas px-2 py-1.5">
            <div class="text-sm font-bold tabular-nums">{stats.landPct.toFixed(0)}%</div>
            <div class="text-[10px] uppercase tracking-wide text-ink-faint">land</div>
          </div>
          <div class="rounded-ui border border-line bg-canvas px-2 py-1.5">
            <div class="text-sm font-bold tabular-nums">{stats.habitablePct.toFixed(0)}%</div>
            <div class="text-[10px] uppercase tracking-wide text-ink-faint">habitable</div>
          </div>
          <div class="rounded-ui border border-line bg-canvas px-2 py-1.5">
            <div class="text-sm font-bold tabular-nums">{stats.icePct.toFixed(0)}%</div>
            <div class="text-[10px] uppercase tracking-wide text-ink-faint">ice</div>
          </div>
          <div class="rounded-ui border border-line bg-canvas px-2 py-1.5">
            <div class="text-sm font-bold tabular-nums">{stats.avgTemp.toFixed(1)}°C</div>
            <div class="text-[10px] uppercase tracking-wide text-ink-faint">avg temp</div>
          </div>
          <div class="rounded-ui border border-line bg-canvas px-2 py-1.5">
            <div class="text-sm font-bold tabular-nums">{stats.pressureBar.toFixed(1)} bar</div>
            <div class="text-[10px] uppercase tracking-wide text-ink-faint">pressure</div>
          </div>
        </div>

        <div class="w-full">
          <canvas
            bind:this={canvasEl}
            class={viewMode === 'sphere' ? 'mx-auto block aspect-square w-full max-w-[540px] rounded-ui border border-line bg-canvas' : 'mx-auto block aspect-[2/1] w-full max-w-[860px] rounded-ui border border-line bg-canvas'}
            aria-label="Procedural planet rendering. Sphere view shows day and night shading with an atmosphere rim; map view is flat, plates view outlines tectonic plates."
          ></canvas>
        </div>
        <p class="mt-2.5 text-[11px] text-ink-faint tabular-nums">
          {stats.plateCount} plates · gravity {stats.gravity.toFixed(1)} g · forest cover {stats.forestPct.toFixed(0)}%
        </p>
      </section>

      <section class="order-4 rounded-ui border border-line bg-surface p-3.5 lg:order-none" aria-label="Biome legend">
        <h2 class="mb-2.5 text-xs font-semibold uppercase tracking-wider">Biomes on this world</h2>
        <ul class="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
          {#each biomeLegend as entry}
            <li class="flex items-center gap-2">
              <span
                class="h-3 w-3 shrink-0 rounded-sm border border-line"
                style={`background: rgb(${entry.biome.rgb[0]}, ${entry.biome.rgb[1]}, ${entry.biome.rgb[2]})`}
                aria-hidden="true"
              ></span>
              <span class="truncate">{entry.biome.name}</span>
              <span class="ml-auto text-ink-faint tabular-nums">{entry.pct.toFixed(1)}%</span>
            </li>
          {/each}
        </ul>
      </section>

      <section class="order-5 rounded-ui border border-line bg-surface p-3.5 lg:order-none" aria-label="How to read this planet">
        <h2 class="mb-2.5 text-xs font-semibold uppercase tracking-wider">How to read this world</h2>
        <ul class="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-soft">
          <li>The dark limb never moves: sunlight is fixed in space, so rotation carries continents through day and night. Ocean glint is strongest near the specular point.</li>
          <li>Switch to Plates and the black seams are where crust collides. Converging edges pile up rock (the continent noise there becomes mountains), diverging edges sink into rifts and new ocean floor.</li>
          <li>Biomes follow Whittaker's logic: temperature falls with latitude and altitude, moisture comes from a second noise field, and the pair picks desert, rainforest, taiga or tundra at every cell.</li>
          <li>The rim is the atmosphere talking. Oxygen glows blue, carbon dioxide rusts orange, methane goes teal, and a thin sky barely registers.</li>
        </ul>
      </section>
    </div>
  </main>

  <footer class="px-5 pb-4 text-center text-xs text-ink-faint">
    A seeded world generator in the browser: 3D noise on the sphere, plate tectonics, latitude climate, Whittaker biomes. Every seed is a different sky.
  </footer>

  <Toaster position="bottom-right" />
</div>
