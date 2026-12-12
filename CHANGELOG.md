# Changelog

All notable changes to Planet Factory. Versions are ordered newest first.

## [Unreleased]

### Added

- Detail slider in the View panel (Eco, Balanced, Sharp, Ultra): generation grid from 192x96 to 512x256 texels with matching sphere render size from 360px to 640px, live readout, rebuild on release, persisted with the other settings.

### Changed

- Sharper rendering: generation grid raised from 224x112 to 384x192 texels and the sphere render from 480px to 560px, with per-texel ground color variation from the stored roughness field plus dryness and cold tints, so biomes no longer read as flat fills.

## 0.1.0 (2026-12-12)

### Added

- Procedural planet generation from a single seed: seamless 3D-noise elevation, moisture, temperature and cloud fields sampled on the sphere, with a generated name and catalog designation per world.
- Tectonic plates (12, or 16 on super-Earths) with Euler-pole velocities: convergent boundaries build mountain belts, divergent boundaries sink rifts, and a diagnostic Plates view colors each plate with black seams.
- Ocean coverage presets (12% to 85%) enforced by elevation quantile, depth-shaded oceans, sea ice, and latitude-and-altitude climate feeding Whittaker-style biome classification across 14 biomes with a live legend.
- Atmosphere presets (oxygen, carbon dioxide, methane, thin) driving sky color, fresnel rim glow and an illustrative surface pressure; geography is invariant to the sky preset.
- Spinning sphere rendering with fixed-sun terminator, ocean specular glint, drifting clouds and starfield, plus flat map view of the same data, pause and spin-speed controls, and six headline stats (ocean, land, habitable, ice, mean temperature, pressure).
- Phone-first layout with view controls and the planet first, settings and seed persisted across visits, and unit tests for determinism, coverage, tectonics lift, biome rules and atmosphere invariance. Built on the house `@monos/ui` kit with light/dark themes, GitHub Pages deployment, and the house-standard repository layout from day one.
