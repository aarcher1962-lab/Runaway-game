// Reusable three-lane endless-runner engine.
// A "theme" (see src/games/*/theme.js) supplies all the art; this file owns
// movement, physics, collisions, spawning, difficulty, scoring and the camera.
import * as THREE from 'three';
import { mulberry } from './toon.js';

const LANE_W = 2.5;
const GRAVITY = -44;
const JUMP_V = 14;
const SUPER_JUMP_V = 20.5;
const STEP_UP = 0.65;          // how high a surface can be and still be stepped onto
const SPAWN_AHEAD = 140;
// default difficulty; a theme can override any of these with theme.difficulty
const DIFFICULTY = { startSpeed: 15, maxSpeed: 34, accel: 0.11, minGap: 19, movingTrainsAfter: 15, doubleTrains: 0.35, maxHurdles: 3 };
const PLAYER_HALF_W = 0.32;
const PLAYER_HALF_D = 0.3;
const STAND_H = 1.75, SLIDE_H = 0.85;

const laneX = (l) => (l - 1) * LANE_W;
// free GPU memory for one-off geometry when scenery/obstacles are recycled
function disposeTree(root) {
  root.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.userData.keep && !o.userData.noOutline) o.geometry.dispose(); });
}

export class Runner {
  constructor(canvas, theme, hooks = {}) {
    this.theme = theme;
    this.hooks = hooks;
    this.diff = { ...DIFFICULTY, ...(theme.difficulty || {}) };
    this.tunnelLen = theme.tunnelLength || 30;
    this.audio = hooks.audio;
    this.rng = Math.random;

    // --- renderer / scene
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffffff, 70, 175);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);

    const hemi = this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.6);
    this.scene.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 18, bottom: -18, near: 1, far: 70 });
    sun.shadow.bias = -0.0008;
    this.scene.add(sun, sun.target);

    this.buildGround();
    // zones: textures and backdrops are built once, then swapped as you travel
    this.zoneLook = theme.zones.map((z) => {
      const track = z.track(); track.repeat.set(1, 80);
      const ground = z.ground(); ground.repeat.set(20, 60);
      const backdrop = z.backdrop(); backdrop.visible = false; this.scene.add(backdrop);
      return { sky: z.sky(), track, ground, backdrop };
    });
    this.upgrades = {}; this.baseMult = 1;

    // --- actors
    this.setCharacter(hooks.character || theme.characters[0].id);
    this.companion = theme.buildCompanion();
    this.scene.add(this.companion.group);
    this.chaser = theme.buildChaser();
    this.scene.add(this.chaser.group);

    // blob shadow-ish glow for shield
    this.shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x4ff3ff, transparent: true, opacity: 0.18, depthWrite: false }));
    this.shieldBubble.visible = false;
    this.scene.add(this.shieldBubble);

    this.world = new THREE.Group();   // obstacles, gears, power-ups
    this.scene.add(this.world);
    this.sceneryGroup = new THREE.Group();
    this.scene.add(this.sceneryGroup);

    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.state = 'menu';
    this.reset();
    this.camPos = new THREE.Vector3(1.2, 1.9, -4.6);
    this.camLook = new THREE.Vector3(0, 1.3, 0);
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  setCharacter(id) {
    if (this.player) this.scene.remove(this.player.group);
    this.player = this.theme.buildPlayer(id);
    this.charId = id;
    this.scene.add(this.player.group);
  }

  powerDur(k) { const p = this.theme.powerups[k]; return p.dur + (this.upgrades[k] || 0) * (p.step || 0); }

  zoneIndexAt(d) { return Math.floor(Math.max(0, d) / this.theme.zoneLength) % this.theme.zones.length; }

  applyZone(i) {
    const z = this.theme.zones[i], look = this.zoneLook[i];
    this.zoneLook.forEach((l, j) => (l.backdrop.visible = j === i));
    this.scene.background = look.sky;
    this.scene.fog.color.setHex(z.fog[0]); this.scene.fog.near = z.fog[1]; this.scene.fog.far = z.fog[2];
    this.hemi.color.setHex(z.hemi[0]); this.hemi.groundColor.setHex(z.hemi[1]); this.hemi.intensity = z.hemi[2];
    this.sun.intensity = z.sun;
    this.trackMat.map = look.track; this.trackMat.needsUpdate = true;
    this.sandMat.map = look.ground; this.sandMat.needsUpdate = true;
    this.trackTex = look.track; this.sandTex = look.ground;
    this.zone = i;
  }

  buildGround() {
    const len = 320;
    this.trackMat = new THREE.MeshToonMaterial();
    this.sandMat = new THREE.MeshToonMaterial();
    for (let l = 0; l < 3; l++) {
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(2.3, len), this.trackMat);
      bed.rotation.x = -Math.PI / 2; bed.position.set(laneX(l), 0.02, -len / 2 + 20);
      bed.receiveShadow = true;
      this.scene.add(bed);
      for (const s of [-0.62, 0.62]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, len), new THREE.MeshToonMaterial({ color: 0xc9d1db }));
        rail.position.set(laneX(l) + s, 0.1, -len / 2 + 20);
        rail.receiveShadow = true;
        this.scene.add(rail);
      }
    }
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(240, len), this.sandMat);
    sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0, -len / 2 + 20);
    sand.receiveShadow = true;
    this.scene.add(sand);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // keep enough sideways view on a tall phone screen
    const minHFov = 56 * Math.PI / 180;
    const vfov = 2 * Math.atan(Math.tan(minHFov / 2) / aspect) * 180 / Math.PI;
    this.camera.fov = Math.min(78, Math.max(58, vfov));
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------
  reset() {
    for (const o of [...(this.obstacles || []), ...(this.items || [])]) this.world.remove(o.mesh);
    for (const s of this.scenery || []) this.sceneryGroup.remove(s.group);
    this.obstacles = []; this.items = []; this.scenery = [];
    this.D = 0; this.t = 0; this.speed = this.diff.startSpeed;
    this.score = 0; this.gears = 0; this.combo = 0; this.comboTimer = 0;
    this.lane = 1; this.prevLane = 1; this.px = 0; this.prevPx = 0;
    this.y = 0; this.vy = 0; this.onGround = true; this.slideT = 0; this.fastDrop = false;
    this.chaseT = 3.0; this.chaserZ = 2.4; this.stumbleT = 0; this.invulnT = 0;
    this.power = {}; this.dieT = 0; this.shake = 0;
    this.nextRowD = 70; this.laneEnd = [0, 0, 0]; this.trainSpan = [[0, 0], [0, 0], [0, 0]];
    this.powerCooldown = 8;
    this.sideNext = [-10, -10];
    this.poleNext = 0;
    this.tunnelsBuilt = new Set();
    this.lapZone = 0;            // zones passed this run (keeps counting after looping)
    this.stats = { jumps: 0, slides: 0, powerups: 0, roof: 0, zones: 0 };
    this.applyZone(0);
    this.sceneRng = mulberry(Math.floor(Math.random() * 1e9));
    this.fillScenery();
  }

  start() {
    if (this.state === 'play') return;
    if (this.state === 'over') this.reset();
    this.state = 'play';
    this.audio && this.audio.startMusic();
  }

  pause(p) {
    if (this.state === 'play' && p) { this.state = 'paused'; this.audio && this.audio.stopMusic(); }
    else if (this.state === 'paused' && !p) { this.state = 'play'; this.last = performance.now(); this.audio && this.audio.startMusic(); }
  }

  action(a) {
    if (this.state !== 'play') return;
    const au = this.audio;
    if (a === 'left' || a === 'right') {
      const nl = Math.max(0, Math.min(2, this.lane + (a === 'left' ? -1 : 1)));
      if (nl === this.lane) return;
      this.prevLane = this.lane; this.lane = nl; au && au.lane();
    } else if (a === 'up') {
      if (this.onGround) {
        const sup = this.power.boots > 0;
        this.vy = sup ? SUPER_JUMP_V : JUMP_V; this.onGround = false; this.slideT = 0;
        this.stats.jumps++;
        sup ? au && au.superJump() : au && au.jump();
      }
    } else if (a === 'down') {
      if (!this.onGround) { this.fastDrop = true; this.vy = Math.min(this.vy, -18); }
      if (this.slideT <= 0) this.stats.slides++;
      this.slideT = 0.75; au && au.slide();
    }
  }

  // ------------------------------------------------------------------
  // spawning
  addObstacle(kind, lane, d, opts = {}) {
    const mesh = this.theme.buildObstacle(kind, opts);
    const spec = {
      barrier: { L: 0.5, w: 2.0, yMin: 0, yMax: 1.0, top: null },
      beam: { L: 0.5, w: 2.2, yMin: 1.15, yMax: 3.0, top: null },
      cart: { L: 2.4, w: 1.8, yMin: 0, yMax: 1.45, top: 1.45 },
      train: { L: opts.length, w: 2.4, yMin: 0, yMax: 3.0, top: 3.0 },
      ramp: { L: opts.length, w: 2.3, yMin: 0, yMax: 3.0, top: 3.0, ramp: true },
    }[kind];
    const extra = mesh.userData.frontExtra || 0;  // locomotive nose
    const o = { kind, lane, d, mesh, speed: opts.speed || 0, ...spec, frontExtra: extra };
    mesh.position.x = laneX(lane);
    this.world.add(mesh);
    this.obstacles.push(o);
    this.laneEnd[lane] = Math.max(this.laneEnd[lane], d + o.L);
    return o;
  }

  lanesBlockedByTrains(d0, d1, except) {
    let n = 0;
    for (let l = 0; l < 3; l++) {
      if (l === except) continue;
      const [a, b] = this.trainSpan[l];
      if (a < d1 + 6 && b > d0 - 6) n++;
    }
    return n;
  }

  addTrain(lane, d, withRamp, moving = false) {
    const len = moving ? 14 : [10, 14, 18, 24][Math.floor(this.rng() * 4)];
    let dd = d;
    if (withRamp) { this.addObstacle('ramp', lane, d, { length: 7, height: 3.0 }); dd = d + 7; }
    const cols = this.theme.zones[this.zoneIndexAt(d)].trainColors;
    const color = cols[Math.floor(this.rng() * cols.length)];
    const o = this.addObstacle('train', lane, dd, { length: len, color, engine: moving, speed: moving ? 12 : 0 });
    if (!moving && !withRamp) this.trainSpan[lane] = [d, dd + len];
    else if (moving) this.trainSpan[lane] = [this.D, dd + len + 60];
    else this.trainSpan[lane] = [d + 7, dd + len]; // ramp makes it climbable, but still a wall from the side
    return o;
  }

  addGearLine(lane, d, n = 6) {
    for (let i = 0; i < n; i++) {
      const gd = d + i * 2.6;
      this.addItem('gear', lane, gd, this.surfaceAt(lane, gd) + 1.0);
    }
  }

  // Height a gear should float at given what's in the lane at distance gd.
  surfaceAt(lane, gd) {
    let h = 0;
    for (const o of this.obstacles) {
      if (o.lane !== lane || o.speed) continue;
      if (gd < o.d - 2.5 || gd > o.d + o.L + 1.5) continue;
      if (o.ramp) h = Math.max(h, o.top * Math.min(1, Math.max(0, (gd - o.d) / o.L)));
      else if (o.top !== null && gd >= o.d - 0.3 && gd <= o.d + o.L) h = Math.max(h, o.top);
      else if (o.kind === 'barrier') h = Math.max(h, 1.7 - Math.abs(gd - o.d) * 0.35);
      else if (o.kind === 'beam' && Math.abs(gd - o.d) < 1.5) h = Math.min(h, -0.45);
    }
    return h;
  }

  addItem(type, lane, d, y) {
    const mesh = type === 'gear' ? this.theme.buildCollectible() : this.theme.buildPowerup(type);
    mesh.position.set(laneX(lane), y, 0);
    this.world.add(mesh);
    this.items.push({ type, lane, d, y, mesh, x: laneX(lane), taken: false });
  }

  spawnRow(d) {
    const rng = this.rng;
    const free = [0, 1, 2].filter((l) => this.laneEnd[l] < d - 3);
    if (!free.length) return;
    const level = Math.min(1, this.t / 120);
    const r = rng();
    let gearLane = free[Math.floor(rng() * free.length)];

    if (r < 0.38) {
      // trains: one or two lanes, maybe with a ramp so you can run on the roofs
      const want = rng() < this.diff.doubleTrains + level * 0.3 ? 2 : 1;
      const lanes = free.slice().sort(() => rng() - 0.5).slice(0, want);
      for (const l of lanes) {
        const blocked = this.lanesBlockedByTrains(d, d + 30, l);
        const ramp = blocked >= 2 || rng() < 0.4;
        this.addTrain(l, d, ramp);
        if (ramp && rng() < 0.8) { this.addGearLine(l, d + 1, 10); gearLane = -1; }
      }
      if (gearLane >= 0 && lanes.includes(gearLane)) gearLane = free.find((l) => !lanes.includes(l)) ?? -1;
    } else if (r < 0.86) {
      // hurdles
      const n = Math.min(this.diff.maxHurdles, 1 + (rng() < 0.3 + level * 0.4 ? 1 : 0) + (rng() < level * 0.3 ? 1 : 0));
      const lanes = free.slice().sort(() => rng() - 0.5).slice(0, n);
      for (const l of lanes) {
        const k = rng();
        this.addObstacle(k < 0.4 ? 'barrier' : k < 0.75 ? 'beam' : 'cart', l, d);
      }
    } else if (this.t > this.diff.movingTrainsAfter) {
      // an oncoming runaway express! only in a lane with nothing else ahead
      const l = [0, 1, 2].find((x) => this.laneEnd[x] < this.D + 5 && this.lanesBlockedByTrains(this.D, d + 60, x) < 2);
      if (l !== undefined) {
        this.addTrain(l, d + 30, false, true);
        gearLane = [0, 1, 2].find((x) => x !== l && free.includes(x)) ?? -1;
      }
    }
    if (gearLane >= 0 && rng() < 0.75) this.addGearLine(gearLane, d - 8 + rng() * 4, 5 + Math.floor(rng() * 4));

    // power-ups
    if (this.powerCooldown <= 0 && rng() < 0.5) {
      const types = Object.keys(this.theme.powerups);
      const l = free[Math.floor(rng() * free.length)];
      this.addItem(types[Math.floor(rng() * types.length)], l, d + 12, this.surfaceAt(l, d + 12) + 1.2);
      this.powerCooldown = 14 + rng() * 10;
    }
  }

  // Where the tunnel into the next zone starts, if distance d is inside one.
  tunnelAt(d) {
    const L = this.theme.zoneLength;
    const k = Math.round(d / L);
    if (k < 1) return null;
    const b = k * L;
    return d >= b - 3 && d <= b + this.tunnelLen + 3 ? b : null;
  }

  placeScenery(p, x, d, side) {
    let g = p.group;
    if (side > 0 && !p.span) {   // pieces are built for the left side: turn them round
      const outer = new THREE.Group(); g.rotation.y = Math.PI; g.position.z = -p.length; outer.add(g); g = outer;
    }
    p.ud = p.group.userData; p.group = g; p.x = x; p.d = d;
    g.position.set(x, 0, this.D - d);
    this.sceneryGroup.add(g); this.scenery.push(p);
  }

  fillScenery() {
    const th = this.theme, rng = this.sceneRng, L = th.zoneLength;
    // tunnels between zones
    for (let k = Math.max(1, Math.floor(this.D / L)); k * L < this.D + 190; k++) {
      if (this.tunnelsBuilt.has(k)) continue;
      this.tunnelsBuilt.add(k);
      this.placeScenery(th.buildTunnel(th.zones[k % th.zones.length]), 0, k * L, 0);
    }
    while (this.sideNext[0] < this.D + 190 || this.sideNext[1] < this.D + 190) {
      const side = this.sideNext[0] <= this.sideNext[1] ? 0 : 1;
      const sgn = side ? 1 : -1;
      const d = this.sideNext[side];
      const tb = this.tunnelAt(d);
      if (tb !== null) { this.sideNext[side] = tb + this.tunnelLen + 3.5; continue; }
      const p = th.zones[this.zoneIndexAt(d)].piece(rng, sgn);
      const big = p.length > 3.5;
      this.placeScenery(p, sgn * (big ? 6.4 : 5.2 + rng() * 3), d, sgn);
      this.sideNext[side] += p.length + 0.6 + rng() * 2.5;
    }
    while (this.poleNext < this.D + 190) {
      const d = this.poleNext;
      const z = th.zones[this.zoneIndexAt(d)];
      const tb = this.tunnelAt(d);
      if (tb !== null) { this.poleNext = tb + this.tunnelLen + 4; continue; }
      const first = z.pole(rng);
      if (first.span) this.placeScenery(first, 0, d, 0);
      else { this.placeScenery(first, -4.3, d, -1); this.placeScenery(z.pole(rng), 4.3, d, 1); }
      this.poleNext += z.poleGap || 18;
    }
  }

  // ------------------------------------------------------------------
  // collision helpers (player is always at z ≈ 0; things have z = D - d)
  overlapsZ(o) {
    const front = this.D - o.d + o.frontExtra;   // nearest edge (z)
    const back = this.D - o.d - o.L;              // far edge
    return front > -PLAYER_HALF_D && back < PLAYER_HALF_D;
  }
  overlapsX(o, px) { return Math.abs(px - laneX(o.lane)) < o.w / 2 + PLAYER_HALF_W - 0.15; }

  groundAt(px, y) {
    let g = 0;
    for (const o of this.obstacles) {
      if (o.top === null || !this.overlapsX(o, px) || !this.overlapsZ(o)) continue;
      let h = o.top;
      if (o.ramp) h = o.top * Math.min(1, Math.max(0, (this.D - o.d) / o.L));
      if (h <= y + STEP_UP) g = Math.max(g, h);
    }
    return g;
  }

  stumble() {
    if (this.stumbleT > 0 && this.chaseT > 0) { this.crash(true); return; }
    this.audio && this.audio.stumble();
    this.stumbleT = 0.45; this.chaseT = 7; this.shake = 0.25;
    this.hooks.onStumble && this.hooks.onStumble();
  }

  crash(caught = false) {
    if (this.invulnT > 0) return;
    if (this.power.shield > 0 && !caught) {
      this.power.shield = 0; this.invulnT = 1.5; this.shake = 0.3;
      this.audio && this.audio.shieldBreak();
      return 'shielded';
    }
    this.state = 'dying'; this.dieT = 0; this.shake = 0.5;
    this.audio && (this.audio.crash(), this.audio.stopMusic());
  }

  // ------------------------------------------------------------------
  update(dt) {
    const th = this.theme;
    this.t += dt;
    const df = this.diff;
    this.speed = Math.min(df.maxSpeed, df.startSpeed + this.t * df.accel);
    this.D += this.speed * dt;
    const mult = (this.power.x2 > 0 ? 2 : 1) * this.baseMult;
    this.score += this.speed * dt * 0.6 * mult;
    this.powerCooldown -= dt;
    for (const k in this.power) this.power[k] = Math.max(0, this.power[k] - dt);
    this.invulnT = Math.max(0, this.invulnT - dt);
    this.stumbleT = Math.max(0, this.stumbleT - dt);
    this.chaseT = Math.max(0, this.chaseT - dt);
    this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0;

    // spawn ahead
    while (this.nextRowD < this.D + SPAWN_AHEAD) {
      this.spawnRow(this.nextRowD);
      const gap = Math.max(this.diff.minGap, 32 - (this.speed - this.diff.startSpeed) * 0.65);
      this.nextRowD += gap + this.rng() * 8;
    }
    this.fillScenery();

    // horizontal
    this.prevPx = this.px;
    const tx = laneX(this.lane);
    this.px += (tx - this.px) * Math.min(1, dt * 16);
    if (Math.abs(tx - this.px) < 0.01) { this.px = tx; this.prevLane = this.lane; }

    // vertical
    this.vy += GRAVITY * (this.fastDrop ? 2.2 : 1) * dt;
    this.y += this.vy * dt;
    const ground = this.groundAt(this.px, this.y);
    if (this.y <= ground) {
      this.y = ground; this.vy = 0; this.onGround = true; this.fastDrop = false;
    } else if (this.y > ground + 0.05) {
      this.onGround = this.y - ground < 0.06 && this.vy <= 0;
    }
    this.slideT = Math.max(0, this.slideT - dt);

    // move obstacles; moving trains also drive toward the player
    for (const o of this.obstacles) {
      if (o.speed) o.d -= o.speed * dt;
      o.mesh.position.z = this.D - o.d;
    }

    // collisions
    if (this.invulnT <= 0) {
      const h = this.slideT > 0 ? SLIDE_H : STAND_H;
      for (const o of this.obstacles) {
        if (o.hit || !this.overlapsZ(o) || !this.overlapsX(o, this.px)) continue;
        let surf = o.top;
        if (o.ramp) surf = o.top * Math.min(1, Math.max(0, (this.D - o.d) / o.L));
        if (surf !== null && this.y >= surf - STEP_UP) continue; // standing on it / stepping up
        if (this.y + h <= o.yMin + 0.05 || this.y >= o.yMax - 0.05) continue; // passes over / under
        const wasInX = this.overlapsX(o, this.prevPx) && Math.abs(this.prevPx - this.px) < 0.02;
        const sideHit = !wasInX && this.prevLane !== this.lane;
        if (sideHit) {
          // bounce back to the lane we came from
          this.lane = this.prevLane; this.stumble();
          break;
        }
        const res = this.crash();
        if (res === 'shielded') { o.hit = true; o.mesh.visible = false; }
        break;
      }
    }

    // items
    const magnet = this.power.magnet > 0;
    for (const it of this.items) {
      if (it.taken) continue;
      let z = this.D - it.d;
      if (magnet && it.type === 'gear' && z > -28 && z < 3) {
        it.pull = true;
      }
      if (it.pull) {
        it.x += (this.px - it.x) * Math.min(1, dt * 10);
        it.y += (this.y + 1 - it.y) * Math.min(1, dt * 10);
        it.d += (this.D - it.d) * Math.min(1, dt * 10);
        z = this.D - it.d;
      }
      it.mesh.position.set(it.x, it.y + (it.type === 'gear' ? 0 : Math.sin(this.t * 3) * 0.15), z);
      it.mesh.rotation.y += dt * (it.type === 'gear' ? 3.5 : 1.5);
      if (Math.abs(z) < 0.9 && Math.abs(it.x - this.px) < 1.0 && Math.abs(it.y - (this.y + 0.9)) < 1.3) {
        it.taken = true; it.mesh.visible = false;
        if (it.type === 'gear') {
          this.gears += 1; this.score += 10 * mult; this.combo++; this.comboTimer = 0.6;
          this.audio && this.audio.gear(this.combo);
        } else {
          this.power[it.type] = this.powerDur(it.type);
          this.stats.powerups++;
          this.audio && this.audio.powerup();
          this.hooks.onPowerup && this.hooks.onPowerup(it.type);
        }
      }
    }

    // clean up passed things
    const gone = (z) => z > 14;
    this.obstacles = this.obstacles.filter((o) => { if (gone(this.D - o.d - o.L)) { this.world.remove(o.mesh); disposeTree(o.mesh); return false; } return true; });
    this.items = this.items.filter((it) => { if (it.taken || gone(this.D - it.d)) { this.world.remove(it.mesh); return false; } return true; });
    this.scenery = this.scenery.filter((s) => {
      const z = this.D - s.d;
      s.group.position.z = z;
      const ud = s.ud;
      if (ud) {
        if (ud.spinners) for (const [obj, ax, sp] of ud.spinners) obj.rotation[ax] += dt * sp;
        if (ud.flame) ud.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1);
        if (ud.sway) ud.sway.forEach((p, i) => (p.rotation.z = Math.sin(this.t * 1.6 + i) * 0.18));
        if (ud.puffs) ud.puffs.children.forEach((p, i) => { p.position.y = ((this.t * 1.2 + i * 1.6) % 6.4); p.scale.setScalar(1 + p.position.y * 0.35); });
      }
      if (z - s.length > 25) { this.sceneryGroup.remove(s.group); disposeTree(s.group); return false; }
      return true;
    });

    // scrolling ground
    // zone change happens in the middle of the tunnel, where it's dark
    const zi = this.zoneIndexAt(this.D - this.tunnelLen / 2);
    if (zi !== this.zone && this.D > this.theme.zoneLength) {
      this.applyZone(zi);
      this.stats.zones++;
      this.hooks.onZone && this.hooks.onZone(this.theme.zones[zi], this.stats.zones);
    }
    if (this.onGround && this.y > 2.5) this.stats.roof += this.speed * dt;
    this.trackTex.offset.y = (this.D / 320) * 80 % 1;
    this.sandTex.offset.y = (this.D / 320) * 60 % 1;
  }

  updateDying(dt) {
    this.dieT += dt;
    this.vy += GRAVITY * dt; this.y = Math.max(this.groundAt(this.px, this.y), this.y + this.vy * dt);
    if (this.dieT > 1.3 && this.state === 'dying') {
      this.state = 'over';
      this.hooks.onGameOver && this.hooks.onGameOver({ score: Math.floor(this.score), gears: this.gears, distance: Math.floor(this.D), stats: this.stats });
    }
  }

  // ------------------------------------------------------------------
  loop(now) {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.frame(dt);
  }

  frame(dt) {
    if (this.state === 'play') this.update(dt);
    else if (this.state === 'dying') this.updateDying(dt);

    const P = this.player;
    const playing = this.state === 'play';
    let pose = 'idle';
    if (this.state === 'dying' || this.state === 'over') pose = 'fall';
    else if (this.state !== 'menu') {
      pose = this.stumbleT > 0 ? 'stumble' : this.slideT > 0 ? 'slide' : !this.onGround ? 'jump' : 'run';
    }
    if (this.state !== 'paused') P.animate(pose, dt, this.speed);
    P.group.position.set(this.px, this.y, 0);
    P.group.rotation.y = 0;
    P.group.rotation.z = (this.px - laneX(this.lane)) * 0.12;
    P.group.visible = !(this.invulnT > 0 && Math.floor(this.invulnT * 12) % 2);
    // spring boots glow
    if (P.shoes) P.shoes.forEach((s) => (s.scale.setScalar(this.power.boots > 0 ? 1.15 : 1)));

    // companion follows a little behind and to the side
    const C = this.companion.group;
    const cTarget = new THREE.Vector3(this.px + 1.05, this.y + 2.0, 0.6);
    if (this.state === 'menu') cTarget.set(-1.0, 1.9, -0.2);
    C.position.lerp(cTarget, Math.min(1, dt * 6));
    C.rotation.y = this.state === 'menu' ? Math.PI : 0;
    if (this.state !== 'paused') this.companion.animate(dt);

    // chaser: close when chasing, off-screen otherwise, catches you when you crash
    const H = this.chaser.group;
    const co = { x: 1.1, z: 3.4, caught: 2.0, ...(this.theme.chaserOffset || {}) };
    let cz = this.chaseT > 0 ? co.z : 16 + co.z;
    if (this.state === 'dying' || this.state === 'over') cz = co.caught;
    if (this.state === 'menu') cz = 30;
    this.chaserZ += (cz - this.chaserZ) * Math.min(1, dt * (this.state === 'dying' ? 3 : 1.5));
    H.position.set(this.px + (this.lane === 0 ? co.x : -co.x), 0, this.chaserZ);
    H.visible = this.chaserZ < 12 + co.z;
    if (this.state === 'play' || this.state === 'dying') this.chaser.animate(dt, this.speed);

    // shield bubble
    this.shieldBubble.visible = this.power.shield > 0;
    this.shieldBubble.position.set(this.px, this.y + 0.95, 0);

    // camera
    let camT, lookT;
    if (this.state === 'menu') {
      camT = new THREE.Vector3(1.3, 1.55, -4.6); lookT = new THREE.Vector3(-0.3, 0.55, 0);
    } else {
      camT = new THREE.Vector3(this.px * 0.8, 4.6 + this.y * 0.7, 6.8);
      lookT = new THREE.Vector3(this.px * 0.85, 1.0 + this.y * 0.7, -9);
    }
    const k = Math.min(1, dt * (this.state === 'menu' ? 3 : 7));
    this.camPos.lerp(camT, k); this.camLook.lerp(lookT, k);
    this.camera.position.copy(this.camPos);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
    }
    this.camera.lookAt(this.camLook);

    // sun follows the action so shadows stay crisp
    this.sun.position.set(this.px - 7, 16, 8);
    this.sun.target.position.set(this.px, 0, -8);

    this.renderer.render(this.scene, this.camera);

    if (playing && this.hooks.onHud) {
      const powers = Object.entries(this.power).filter(([, v]) => v > 0)
        .map(([k, v]) => ({ type: k, frac: v / this.powerDur(k) }));
      this.hooks.onHud({ score: Math.floor(this.score), gears: this.gears, mult: this.power.x2 > 0 ? 2 : 1, powers, chasing: this.chaseT > 0 });
    }
  }
}
