# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web. A single-page procedural world generator that runs entirely in the browser and is published on GitHub Pages. Worlds are computed from seeds on the device; nothing is uploaded, stored server-side or tracked.

## Users

Worldbuilding-curious visitors, sci-fi readers and game tinkerers who want a plausible planet in seconds, plus anyone who has seen noise-based terrain demos and wondered what climate and tectonics would do to the picture. Phone visitors are first-class: view controls and the planet come first, parameters below.

## Product Purpose

Planet Factory makes world generation inspectable: one seed produces elevation, oceans, plates, climate, biomes and an atmosphere, and three views (sphere, map, plates) let the visitor connect the geology to the geography. Success is a visitor who rolls a frozen waterworld, switches to Plates to find the seams that stranded its ice, and rolls again.

## Positioning

Procedural planet generators usually stop at pretty noise. The literature Planet Factory follows goes further: RedBlobGames' sphere generation notes build tectonic plates with convergent-boundary mountains and note that simple moisture fields beat fake atmospheric simulation for a first pass; Whittaker biome classification turns temperature and moisture into ecosystems; seeded generators like mappa treat a handful of global scalars (radius, ocean fraction, solar input) as the world's identity. Planet Factory packages that pipeline into one page: fields on the sphere, plates with Euler-pole motion, quantile sea level, latitude climate, Whittaker biomes, and an atmosphere preset that colors the sky without touching the ground.

## Operating Context

The visitor opens the page on a rotating temperate world, reads its name and cover stats, changes a preset or two (more ocean, hotter climate, violent tectonics), flips between sphere, map and plates, checks which biomes dominate the legend, and rolls a new seed. Sessions are short, tactile and read-heavy: parameters on the left, planet and numbers on the right, the same shape on a phone.

## Capabilities and Constraints

Confirmed capabilities:

- Seeded whole-world generation on a 384x192 spherical grid: elevation, moisture, temperature, cloud and detail fields, plate assignment and boundary strength per cell.
- Tectonic plates (12, or 16 on super-Earths) with Euler-pole velocities; convergent boundaries build mountains, divergent boundaries sink rifts, and the Plates view draws the seams.
- Ocean coverage presets enforced by elevation quantile (12% to 85%), with depth-shaded oceans and sea ice at cold temperatures.
- Latitude-and-altitude climate with a noise term, moisture offset presets, and Whittaker-style biome classification across 14 biomes, summarized in a live legend with per-biome shares.
- Atmosphere presets (oxygen, carbon dioxide, methane, thin) driving rim color, glow strength and an illustrative surface pressure derived with gravity; clouds as a separate drifting noise field with coverage presets.
- Sphere rendering with fixed-sun terminator, ocean specular glint, drifting clouds and fresnel atmosphere tint, bilinearly sampled from the generated textures; flat map and plates renderings of the same data.
- Planet naming and designation from the seed, six headline stats (ocean, land, habitable, ice, mean temperature, pressure), and settings plus seed persisted across visits.

Constraints that future work must preserve:

- Generate on the sphere. Fields are sampled along 3D directions, never as 2D lat/lon noise; an equirectangular heightmap reintroduces the seam and pole pinching the model exists to avoid.
- Ocean coverage means the preset number. Sea level stays a quantile of the elevation distribution; switching to a fixed sea level would make coverage a coin toss per seed.
- Atmosphere must not move geography. Sky presets change color, glow and pressure only. The test that pins elevation invariance across atmosphere presets is the contract.
- Convergence must stay asymmetric. Convergent boundaries build (strong term), divergent boundaries sink (weak term); equalizing them erases the violent-versus-dormant elevation difference the tests assert.
- Sphere cost stays bounded per Detail preset. Internal renders run 360px (Eco) to 640px (Ultra) with bilinear sampling over grids from 192x96 to 512x256 (Sharp 384x192 at 560px by default); raising a preset needs a check of frame time on a modest phone first.

Explicitly not built, and not to be assumed: hydraulic erosion and river networks, wind-and-rain-shadow atmosphere simulation, seasonal cycles from axial tilt, plate drift over geological time, resource or civilization layers, export of worlds to game formats, and any claim of physical accuracy beyond an illustrative, literature-inspired model.

## Brand Commitments

The name Planet Factory in the top bar (`planet-factory`) with the descriptor "Roll a world. Read its climate." The voice is plain and technical: buttons say "Roll a new planet" and "Hold the planet still", stats are labeled in words (ocean, habitable, pressure), and generated worlds get invented names with catalog designations (PF-3212-K7) in the same breath as their measurements. Biome colors are fixed vocabulary shared by sphere, map and legend.

## Evidence on Hand

Real and verifiable in this repository: the running generator (`src/App.svelte` on `@monos/ui`), the pure planet model and its unit tests (`tests/planet-factory.test.mjs`, 10 checks including quantile coverage, tectonics lift and atmosphere invariance), the production build into `dist/`, screenshots in `docs/screenshots/main.png` and `docs/screenshots/plates.png`, and the deployed site at <https://aa-blinov.github.io/planet-factory/>. Method references follow RedBlobGames' planet-generation notes and the Whittaker tradition, summarized in `docs/architecture.md`.

Not on hand, and not to be invented: measured realism against real exoplanets, joules of anything, user counts, or testimonials. Pressure and temperature figures are model outputs from stated presets, labeled by the panels that show them. There is no telemetry in the product.

## Product Principles

1. **The seed is the world.** Everything visible must derive from the seed plus named presets; no hidden per-load randomness in the geography.
2. **Geology explains geography.** Plates, boundaries and sea level are shown (Plates view) where the terrain they caused is visible, not hidden in a true-procedural black box.
3. **Climate is a place, not a tint.** Temperature and moisture fields decide biomes cell by cell, so changing climate presets visibly re-draws the map instead of filter-washing it.
4. **Sky is not ground.** Atmosphere presets recolor the rim and report pressure; they never quietly reshape continents.
5. **Built on the house kit.** Chrome comes from `@monos/ui`; the generation engine stays framework-free underneath so Node tests pin semantics.

## Accessibility & Inclusion

The canvas carries an aria-label describing the three views, every control is a real button or select reachable by keyboard with visible labels, view state is marked with aria-pressed, and all planet data (stats tiles, biome legend with percentages) is duplicated as text outside the canvas. Known limits, stated honestly: the renders themselves are visual by nature (the legend and stats carry the same information in words), and the sphere animates by default with a pause control as the first action in the View panel.
