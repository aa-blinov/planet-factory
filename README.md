# Planet factory

A procedural planet generator with atmosphere, climate, plate tectonics, oceans and biomes. Roll a seed, watch the world spin, then pull it apart in map and plates views to see why it looks the way it does.

[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Live site](https://img.shields.io/badge/live_site-GitHub_Pages-blue)](https://aa-blinov.github.io/planet-factory/)

---

## Quick start

Hosted version: <https://aa-blinov.github.io/planet-factory/> opens on a slowly rotating temperate world with a blue oxygen sky. Let it spin for a few seconds, then switch to Plates to see the crust seams that built its continents.

From a clean machine, with Node 20 or newer:

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173). The production build is `npm run build` into `dist/`, and `npm run preview` serves that build locally.

## What it does

- **A world from one seed.** Elevation, moisture, temperature and clouds are 3D value-noise fields sampled on the sphere, so there is no seam at the date line and no pinching at the poles. The same seed and settings always rebuild the same planet, name and designation included.
- **Tectonics you can see.** Twelve to sixteen crust plates (spherical Voronoi cells) each rotate around a random Euler axis. Where neighboring plates converge, the boundary term piles elevation into mountain belts; where they diverge, rifts sink. The Plates view colors every plate and draws the seams in black.
- **Oceans by quota.** Sea level is solved as an elevation quantile, so the Ocean coverage preset (desert world 12% to waterworld 85%) means exactly what it says on every roll. Depth shading darkens deep basins and lightens shelves.
- **Climate and biomes.** Temperature falls with latitude and altitude (plus a noise field for currents), moisture comes from its own seeded field, and a Whittaker-style classifier picks rainforest, desert, savanna, taiga, tundra, rock, snow or ice at every cell. The legend under the canvas reports each biome's share of this world.
- **An atmosphere with a personality.** The rim glow and sky color follow the preset: oxygen blue, carbon dioxide rusty orange, methane teal, or a thin near-vacuum sky that barely registers. Pressure is derived from the preset and the planet's gravity. Atmosphere never changes the geography, only the sky above it.
- **A spinning sphere, not a picture.** The sphere view shades a fixed sun (terminator stays put while the world rotates beneath it), adds an ocean specular glint, drifts clouds faster than the surface, and fresnel-tints the limb with the atmosphere color. Map view flattens the same data equirectangularly.
- **Readable numbers.** Ocean, land and habitable shares, ice cover, mean temperature and surface pressure update with every parameter, so a frozen waterworld and a hot desert world announce themselves before you even look at the render.
- **Phone-ready.** On narrow screens the view controls come first, then the planet, with the parameter panel below; every control keeps a thumb-sized target.
- **Light and dark themes.** Built from the house `@monos/ui` kit (gruvbox theme), remembered across visits.

## Screenshots

| Sphere view with terminator, ocean glint and atmosphere rim | Plates view of the same world |
| :---: | :---: |
| ![Planet Factory sphere with green continents, blue oceans and polar ice](docs/screenshots/main.png) | ![Planet Factory tectonic plates view with colored plates and black seams](docs/screenshots/plates.png) |

## Configuration

| Option | Default | What it does |
| --- | --- | --- |
| Ocean coverage | Earth-like (34%) | Sea level as an elevation quantile: 12%, 34%, 58% or 85%. |
| Climate | Temperate | Equatorial temperature baseline, from frozen to hot. |
| Rainfall | Normal | Moisture field offset, from arid through wet. |
| Tectonics | Earth-like | Boundary mountain amplitude and terrain roughness: dormant, earth-like or violent. |
| Planet size | 1.0 R (Earth) | Gravity and feature scale, from 0.7 R to a 1.6 R super-Earth. |
| Atmosphere | Oxygen (blue) | Sky color, rim glow and base pressure. |
| Clouds | Broken clouds | Cloud field coverage threshold (about 10%, 38% or 68%). |
| View | Sphere | Sphere, flat map, or tectonic plates rendering. |
| Detail | Sharp (384×192, sphere 560px) | Slider in the View panel: Eco, Balanced, Sharp or Ultra generation grid (192×96 to 512×256) with matching sphere render size (360px to 640px). The world rebuilds when the slider is released. |
| Spin | Normal | Rotation speed, or hold the planet still with the pause button. |

## How it works

All world logic is a pure module, `src/lib/planets.js`: `createPlanet` samples seeded 3D noise fields on the sphere, assigns each cell to its nearest tectonic plate (Euler-pole velocity per plate, convergence at shared edges builds mountains), solves sea level from the coverage preset, derives temperature from latitude, altitude and noise, and classifies biomes Whittaker-style from temperature and moisture. `src/App.svelte` is the browser shell: it rasterizes biome colors (with ocean depth shading) and plate ids into small equirectangular textures, then renders the sphere per pixel with a fixed sun, ocean specular, drifting clouds and a fresnel atmosphere rim, bilinearly sampled so coastlines stay smooth while rotating. The derivation, and where it borrows from RedBlobGames' planet-generation notes and the Whittaker tradition, is in `docs/architecture.md`.

## Development

```bash
npm ci              # bootstrap, from the committed lockfile
npm test            # unit tests for determinism, coverage, biomes and tectonics
npm run check       # svelte-check over the Svelte sources
npm run build       # production build into dist/
npm run dev         # local development server
```

Before opening a pull request, also run the house-standard check from the `golden-repo` checkout (see `AGENTS.md`). CI runs the tests, the check and the build on every push and pull request; GitHub Pages deploys `dist/` from `main`.

## License

[MIT](LICENSE), © Alexander Blinov.
