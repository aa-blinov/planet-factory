---
name: Planet Factory
description: Visual system for Planet Factory, built on the @monos/ui kit with the gruvbox theme in light and dark modes.
colors:
  canvas: "#282828"
  surface: "#3c3836"
  ink: "#ebdbb2"
  ink-soft: "#b1a491"
  line: "#504945"
  accent: "#83a598"
  danger: "#fb4934"
typography:
  body:
    fontFamily: "\"Medeo Mono\", ui-monospace, SFMono-Regular, monospace"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  title:
    fontFamily: "\"Medeo Mono\", ui-monospace, SFMono-Regular, monospace"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
rounded:
  md: "8px"
spacing:
  sm: "8px"
  md: "16px"
---

# Design system: Planet Factory

## Overview

**Creative North Star: "A telescope eyepiece with a lab notebook"**

Planet Factory is a world-generator workbench built entirely from the owner's `@monos/ui` kit, in the gruvbox theme, dark by default with a persisted light mode, exactly like its sibling projects. The planet is the one luminous object on the page: a shaded sphere with its own weather and sky color, floating in a starfield the canvas draws behind it. Chrome stays quiet monospace around the viewport; the saturated signals are the world's own biomes and atmosphere, because they are the thing being inspected.

Key characteristics:

- Built from kit components: Button, Badge, SelectField and Toaster.
- Bordered `bg-surface` panels on the `bg-canvas` ground; the planet viewport sits in its own bordered well.
- Biome color is a fixed vocabulary shared by sphere, map and legend swatches, defined once in the model.
- Flat chrome: no shadows. The only glow in the product is drawn on the canvas: atmosphere halo, fresnel rim and ocean glint.

## Colors

The kit's gruvbox tokens carry the chrome values (frontmatter shows the dark set; light mode swaps to the warm paper ramp). The world palette is data, not theme: biome RGB triplets live in `src/lib/planets.js`, ocean depth interpolates between shelf and abyss blues in the shell, and the atmosphere preset supplies the rim color (oxygen blue, carbon-dioxide rust, methane teal, thin pale grey).

### Named rules

**The kit rule.** If a control exists in `@monos/ui`, Planet Factory uses it instead of hand-rolling a lookalike. Custom markup stays for the canvas, stat tiles and legend swatches, which are product-shaped reads.

**The vocabulary rule.** A biome keeps its color across sphere, map and legend, and the atmosphere color appears only as sky (halo, rim, badge text), never as ground. Plates view is the one deliberate exception: diagnostic saturation there is muted and seams are near-black.

## Typography

**Display Font:** Medeo Mono (the kit's monospace), bold for the wordmark and the planet name
**Body Font:** Medeo Mono, ui-monospace fallback stack from the kit preset

Hierarchy, real values:

- **Wordmark:** 16-18px semibold — `planet-factory` plus a faint descriptor.
- **Planet name:** 18px bold inside the viewport panel, designation and classification in 12px faint tabular under it.
- **Panel heading:** 12px semibold uppercase, tracked — View, World, Biomes on this world.
- **Stat tiles:** value in 14px bold tabular, label in 10px uppercase faint under it.
- **Legend:** 12px rows, swatch, name, percentage right-aligned in tabular figures.

## Layout

Two columns on wide screens: a 340px working column (View controls, World parameters) and the flexible planet column (viewport panel, biome legend, how-to-read panel), as two stacked columns anchored to the top of the page. Below the large breakpoint the column wrappers dissolve with `display: contents` and everything stacks in a deliberate order — View first, then the planet, then World parameters, then legend and explainer — so the world itself is the first screen on a phone. The sphere canvas is square (maximum 540px, centered); map and plates canvases are 2:1. Stat tiles lay out three across on phones, six across from medium width.

## Elevation & Depth

Flat, per the kit. No shadows anywhere in the chrome. Depth inside the viewport is drawn physics, not decoration: diffuse shading with a fixed sun, a soft terminator, specular glint on oceans, cloud shadows baked into the cloud blend, and the fresnel rim brightening toward the limb. The starfield behind the sphere is dim dots at low alpha, placed by a constant seed so it never crawls.

## Shapes

One radius strategy, the kit's: `rounded-ui` (8px) on panels, buttons, fields, stat tiles and the canvas well. Legend swatches are small rounded squares. The planet itself is a circle in a square canvas; in map and plates modes the same well becomes a 2:1 rectangle.

## Components

### View controls

A segmented row of three mode buttons (Sphere, Map, Plates) with the active mode filled and marked `aria-pressed`, a full-width primary pause/resume button, a boxed spin select, and a full-width clouds toggle. Minimum 36-40px heights keep the row thumbable. Below the spin select, a native range slider (the kit ships no slider) sets generation detail from Eco to Ultra with a live readout of grid and sphere size; the world rebuilds when the slider is released, not mid-drag.

### World parameters

Seven boxed kit selects (ocean coverage, climate, rainfall, tectonics, size, atmosphere, clouds) over a full-width primary "Roll a new planet" button, with the current numeric seed printed under it. Every change rebuilds the world from the same seed.

### Viewport panel

Planet name and designation beside an atmosphere badge, six stat tiles, the canvas, and a one-line footer (plate count, gravity, forest cover) in faint tabular text.

### Legend and explainer

The legend is a two/three-column swatch list sorted by share, percentages included; the explainer panel is a plain bulleted list in soft ink describing the terminator, plate seams, Whittaker logic and atmosphere rim where those things are visible.

## Do's and Don'ts

### Do:

- **Do** reach for a kit component first; hand-rolling a second select style next to the kit one is a defect.
- **Do** keep biome colors identical across sphere, map and legend; the legend is a promise the render must keep.
- **Do** keep the View panel and the planet first on phones; the mobile order is a contract.

### Don't:

- **Don't** tint the whole render with the atmosphere color; the preset colors the sky (halo, rim) and the badge, never the ground.
- **Don't** add CSS glow or drop shadows to the canvas well; all light in this product is drawn per pixel.
- **Don't** saturate the plates view back to candy colors; it is a diagnostic instrument, seams thin and dark.
- **Don't** let stat tiles shrink below tabular legibility on phones; three-across small tiles beat six squeezed ones.
