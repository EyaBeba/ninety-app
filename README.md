# Ninety

A 90-day gym program as a phone app: 3D exercise demos, paced sets, a rest timer, a weight log and progress tracking.

- Static site with no build step. Serve the folder, or host it on GitHub Pages.
- Everything the user enters stays in their own browser.
- `plan.js` holds the week, phases and rules. `moves.js` holds the exercises.
- After changing any file, raise the number in `V` at the top of `sw.js` so phones fetch the new version.

The body model is based on Blender's Human Base Meshes (CC0). 3D uses three.js (MIT).

This is general training information, not medical advice.
