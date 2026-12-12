# AGENTS.md — agent context for `planet-factory`

Planet Factory procedurally generates worlds from a seed: 3D noise fields on the sphere for elevation, moisture, temperature and clouds; Voronoi tectonic plates with Euler-pole motion whose convergent boundaries build mountains; sea level solved as an elevation quantile so ocean presets mean their numbers; latitude-and-altitude climate; Whittaker biomes; and an atmosphere preset that colors the sky and reports a pressure without ever moving geography. The shell renders a shaded spinning sphere (fixed sun, ocean glint, drifting clouds, fresnel rim), a flat map, and a diagnostic plates view.

## Run / build / test

```bash
npm ci                            # install from the committed lockfile (Node >= 20)
npm run dev                       # Vite dev server
npm test                          # node tests/planet-factory.test.mjs
npm run check                     # svelte-check over src/**/*.svelte
npm run build                     # production build into dist/
npm run preview                   # serve the production build locally
python ../golden-repo/scripts/housecheck.py --strict .   # house standard check
```

On this machine the sibling `golden-repo` directory is empty and the standard lives in `../_ref/golden-repo`, so the local command is `python ../_ref/golden-repo/scripts/housecheck.py --strict .`. In CI the pinned `house-style` workflow runs the same checker from `aa-blinov/golden-repo`.

## Where things live

| Path | What it is |
| --- | --- |
| `src/lib/planets.js` | Pure world model: seeded 3D value noise, fBm fields, tectonic plates with Euler velocities, quantile sea level, climate, Whittaker biomes, atmosphere/size/cloud presets, name generation, summary stats. No DOM. |
| `src/App.svelte` | The browser shell on `@monos/ui`: equirectangular surface/plates textures, per-pixel sphere renderer (terminator, specular, clouds, fresnel), RAF rotation loop, parameter rebuilding, settings persistence. |
| `src/app.css` | Kit styles import plus Tailwind directives and the theme-switch guard. |
| `src/main.js` | Mounts `App.svelte`. Nothing else. |
| `tests/planet-factory.test.mjs` | Plain-Node unit tests: determinism, coverage quantiles, biome/plate validity, equator-pole gradient, tectonics lift, moisture effect, atmosphere invariance, classification rules. |

## Commands

- `npm run dev` starts the Vite dev server.
- `npm test` runs the unit tests directly with Node, no bundling.
- `npm run check` runs `svelte-check`.
- `npm run build` produces the production bundle in `dist/` for GitHub Pages.

## Traps

- **Generate on the sphere, never in lat/lon space.** Fields are sampled along 3D direction vectors. A 2D noise heightmap over longitude/latitude reintroduces the date-line seam and pole pinching that 3D sampling exists to avoid (see `docs/architecture.md`).
- **Sea level is a quantile, by contract.** `sorted[floor(coverage * (n-1))]` makes ocean presets exact on every seed. Replacing it with a fixed sea level silently breaks the preset labels and the coverage tests.
- **Convergence is asymmetric on purpose.** Convergent boundary term is stronger than divergent, which is why violent tectonics beats dormant on mean elevation for the same seed — a test pins exactly that. Symmetrizing the terms "for fairness" erases the effect.
- **Atmosphere must not touch geography.** `atmosphereId` feeds only rim color, glow and the pressure stat (with gravity). A test asserts identical elevation and ocean share across atmosphere presets; keep it green.
- **The sun is fixed in view space.** Diffuse/specular use view-space normals against a constant sun direction; rotation shifts each pixel's longitude. Moving the sun with the planet (or shading in planet space) would freeze the terminator onto the surface and kill the day-night sweep. Clouds get their own faster drift (`cloudDrift`), separately from surface rotation.
- **Sphere sampling is bilinear, biome lookup is nearest.** Color and cloud values interpolate between texels so coasts stay smooth while spinning; the biome id (for specular water checks) comes from the nearest texel. Collapsing both to nearest brings back blocky texels; collapsing both to bilinear breaks the ocean mask.
- **The world is not persisted, the settings are.** Only seed, preset ids, view mode, spin and cloud visibility go to localStorage; the planet is rebuilt from the seed on load (generation is fast, grids are not serialized). Do not "fix" this by storing Float32Arrays.
- **Mobile order is a contract.** Below the large breakpoint the column wrappers use `display: contents`, so section `order-*` utilities produce View, Planet, World, Legend, Explainer. Desktop shows two top-anchored stacks (`lg:order-none` resets). Do not reintroduce per-section grid placement that buries the canvas below the parameter panel on phones.
- **Render budget follows the Detail preset.** Eco (192x96 texels, 360px sphere) through Ultra (512x256, 640px), Sharp (384x192, 560px) by default. The sphere loop is a full per-pixel pass with bilinear sampling, so raising a preset needs a check of frame time on a modest phone first; CSS upscaling is the intended sharpness trade. The Detail slider is a native range input (the kit ships no slider) and rebuilds on release (`change`), not on every drag tick. Ground color variation comes from the stored detail (roughness) field plus moisture dryness and cold tints in the texture builder; keep biome fills from going flat again by removing them.
- **`@monos/ui` is pinned to a commit**, deliberately: `"@monos/ui": "github:aa-blinov/monos-ui#78158dc01b46833d3f8b56b0922babf1985eaf91"` (the 2.1.0 tree the siblings were built against). Unpinned, CI's npm re-resolves git-head metadata and upstream's newer dev tree (tailwind v4 in devDependencies against a `^3.4.0` peer) fails `npm ci` with ERESOLVE. Bump the pin deliberately, with a build and CI run to prove it. Locally, install with `npm install --allow-git all` if your npm refuses git dependencies.
- **Reach for a kit component before hand-rolling.** Custom markup stays for the canvas, stat tiles and legend swatches; a second lookalike select next to a kit one is a defect.

## Style / safety rails

- **Comments explain *why*, never *what*.**
- **No emojis**, in any file. The house style bans them and the checker fails the build.
- **Keep `src/lib/planets.js` DOM-free and canvas-free** so `npm test` runs under plain Node.
- **Model honesty.** Pressure, temperature and habitability are outputs of stated presets in a literature-inspired model, labeled as such; never present them as measurements of real exoplanets.
