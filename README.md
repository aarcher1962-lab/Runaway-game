# Runaway! – The Great Escape

A bright, cartoon-style 3D endless runner for phones and desktops, built with [Three.js](https://threejs.org).
Max, a young inventor, and his robot pal Bolt are running through an Old West mining town with
Professor Pickle hot on their heels.

**Play:** https://aarcher1962-lab.github.io/runaway-game/

## How to play

| Action | Phone | Keyboard |
|---|---|---|
| Change lane | Swipe left / right | ← → or A / D |
| Jump | Swipe up | ↑, W or Space |
| Slide (or slam down from a jump) | Swipe down | ↓ or S |
| Pause | ⏸ button | P or Esc |

- **Barriers:** jump. **Low Bridge signs:** slide. **Mine carts:** jump over or onto them.
- **Trains:** change lanes, or run up a wooden ramp and race along the roofs.
- **Runaway Express:** this one is moving toward you. Get out of its lane!
- Bump the side of something and you'll stumble. Professor Pickle catches up, and a second stumble ends the run.

Power-ups: **Gear Magnet**, **Spring Boots** (super jump), **Double Score** and **Bolt Shield** (saves you from one crash).

## Project layout

```
index.html, style.css      page, HUD and menus
src/main.js                wires the game to the HUD, menus and saved scores
src/engine/                shared endless-runner engine (reusable for every game)
  runner.js                lanes, physics, collisions, spawning, difficulty, camera
  input.js                 swipe + keyboard controls
  audio.js                 synthesized sound effects and music
  toon.js                  cartoon materials, outlines, helpers
src/games/runaway/theme.js all Runaway! art: characters, obstacles, gears, power-ups, town
lib/three.module.min.js    Three.js r170 (bundled so the game works without a CDN)
```

A new game (Jungle Rush, Sky Pirates…) is a new folder under `src/games/` that exports a theme
with the same functions as `RunawayTheme`. The engine stays the same.

## Running locally

Any static web server works, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.
