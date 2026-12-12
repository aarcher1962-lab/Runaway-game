# Able's Alley – The Great Escape

A bright, cartoon-style 3D endless runner for phones and desktops, built with [Three.js](https://threejs.org).
Able, a red-headed young inventor, and his robot pal Bolt are running through an Old West mining town with
Professor Pickle hot on their heels.

**Play:** https://aarcher1962-lab.github.io/Runaway-game/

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

## Zones

Every 1,000 m you run through a tunnel into a new zone, and after the fifth the loop starts again:

1. **Old West Town**: saloons, water towers, mine headframes, cactus and mesas
2. **Crystal Mines**: an underground cave with glowing crystals, timber supports and stalactites
3. **Gearworks Factory**: brick mills, smokestacks, giant spinning gears and gas lamps
4. **Dinosaur Park**: palms, ferns, dinosaur statues and a smoking volcano
5. **Future Park**: a night-time neon park with a Ferris wheel, coaster loops and light arches

## Missions and the score multiplier

You always have three missions, like "Jump 20 times in one run" or "Reach the Crystal Mines."
Finish all three and your score multiplier goes up by one (x1 → x2 → x3 …), and a new, harder set appears.

## Gear Shop

Gears you collect are saved between runs. Spend them in the shop on:

- **Power-up upgrades:** 5 levels each, making the power-up last longer.
- **Runners:** Rosie the mechanic (1,200 gears) and Sheriff Able (2,500 gears).

Progress is saved in your browser, so each device keeps its own progress.

## Project layout

```
index.html, style.css      page, HUD and menus
src/main.js                wires the game to the HUD, menus and saved scores
src/engine/                shared endless-runner engine (reusable for every game)
  runner.js                lanes, physics, collisions, spawning, difficulty, camera
  input.js                 swipe + keyboard controls
  audio.js                 synthesized sound effects and music
  progress.js              saved gears, missions + multiplier, upgrades, unlocked runners
  toon.js                  cartoon materials, outlines, helpers
src/games/runaway/
  theme.js                 runners, Bolt, Professor Pickle, obstacles, gears, power-ups
  zones.js                 the five zones and the tunnels between them
  parts.js                 shared shapes and sign textures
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
