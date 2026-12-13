# Able's Alley – The Great Escape

A bright, cartoon-style 3D endless runner for phones and desktops, built with [Three.js](https://threejs.org).
Able, a red-headed young inventor, and his robot pal Bolt are running through an Old West mining town with
Professor Pickle hot on their heels.

**The Misfit Elf's Arcade:** https://aarcher1962-lab.github.io/Runaway-game/

| Game | For | Link |
|---|---|---|
| Able's Alley | Able | https://aarcher1962-lab.github.io/Runaway-game/able/ |
| Greysen's Gauntlet | Greysen | https://aarcher1962-lab.github.io/Runaway-game/greysen/ |
| Kami's Curtain Call | Kami | https://aarcher1962-lab.github.io/Runaway-game/kami/ |
| Indiana Finn | Finlee | https://aarcher1962-lab.github.io/Runaway-game/finlee/ |

Each game has its own link, can be added to a phone's home screen like an app (and then
works offline), and keeps its own saved progress on each device. Indiana Finn also stops
at every new area for a challenge: target range, fishing, a cartoon hunt or clay pigeons.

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
- **Runners:** Kami the Mechanic (1,200 gears) and Sheriff Able (2,500 gears).

Progress is saved in your browser, so each device keeps its own progress.

## Project layout

```
index.html                 The Misfit Elf's Arcade home page (generated)
able/                      Able's Alley: page, app manifest, offline worker, icons (generated)
src/main.js                game screens: HUD, menus, missions, shop
src/save.js                Add to Home Screen / Bookmark buttons
src/game.css               shared game styling
src/engine/                shared endless-runner engine used by every game
  runner.js                lanes, physics, collisions, spawning, zones, camera
  progress.js              saved gears, missions + multiplier, upgrades, runners
  input.js, audio.js, toon.js
src/games/runaway/         Able's Alley art: runners, obstacles, power-ups, five zones
lib/three.module.min.js    Three.js r170
tools/games.json           the list of games (title, colors, theme, status)
tools/game-template.html   page every game is built from
tools/build.py             rebuilds every game page and the arcade home page
tools/make_icon.py         renders a game's app icon from its 3D runner
```

To change a title or add a game: edit `tools/games.json`, then run `python3 tools/build.py`.

## Running locally

Any static web server works, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.
