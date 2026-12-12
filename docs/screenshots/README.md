# Screenshots

Images referenced from the README live in this folder, one file per screen, named after what they show (`main.png` for the sphere view, `plates.png` for the tectonic plates view). They are captured from the running application (dev server or production build, it does not matter which) at a desktop viewport, and replaced when the interface changes enough that the old picture would mislead.

At the time of writing the folder holds two captures of the default seeded world a few seconds into rotation: the shaded sphere with continents, polar ice and atmosphere rim, and the same world's plates view with colored plates and black seams. When a screen changes, recapture it rather than editing the old image: a screenshot that shows a control the product no longer has is worse than none, because the README is the first thing a new visitor believes about the interface.

To recapture: run `npm run dev`, open the page with default settings, let the planet rotate a few seconds so a terminator-lit hemisphere faces the camera, and save the viewport image here under the same name the README references. For the plates capture, switch the view to Plates and shoot the same world. Keep files reasonably small; if a capture grows past comfortable repository size, prefer a tighter crop of the relevant panel over a full-window shot.
