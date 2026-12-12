// RUNAWAY! zones – five themed areas the runner passes through, joined by tunnels.
// Each zone supplies its sky, fog, lighting, ground textures, roadside scenery and backdrop.
// Pieces are built for the LEFT side of the track (front facing +x); the engine turns them
// around for the right side.
import { THREE, toon, shadows, canvasTexture, mesh, mulberry, C, G, box, ball, cylinder, gearGeo, signPlane } from './parts.js';

const STORE_NAMES = ['SALOON', 'GENERAL STORE', 'ASSAY OFFICE', 'GEARWORKS', 'BLACKSMITH', 'HOTEL', 'BANK', 'PICKLE & SONS', 'BARBER', 'SHERIFF', 'TELEGRAPH', 'GOLD RUSH CAFE'];
const FACADE = [0xe85a4f, 0x2bb3c0, 0xf4b942, 0x8fd16a, 0xf28fb1, 0xa98bd9, 0xf2f0e6, 0x5aa9e6];

function storefront(rng, side) {
  const g = new THREE.Group();
  const w = 5 + rng() * 3, h = 4 + rng() * 2.5, d = 5;
  const col = FACADE[Math.floor(rng() * FACADE.length)];
  // the building faces the track: local +x points toward the track
  g.add(box(d, h, w, col, -d / 2, h / 2, -w / 2));
  // false front, taller than the roof, with stepped top
  const fh = h + 1.4;
  g.add(box(0.3, fh, w + 0.2, col, 0.1, fh / 2, -w / 2));
  g.add(box(0.36, 0.5, w * 0.5, col, 0.1, fh + 0.25, -w / 2));
  g.add(box(0.4, 0.22, w + 0.4, 0xffffff, 0.15, fh, -w / 2));
  // sign
  const sign = signPlane(STORE_NAMES[Math.floor(rng() * STORE_NAMES.length)], Math.min(w - 0.6, 4.4), 1.0);
  sign.rotation.y = Math.PI / 2; sign.position.set(0.3, h + 0.35, -w / 2); g.add(sign);
  // windows + door
  g.add(box(0.1, 2.0, 1.0, 0x5a3418, 0.3, 1.0, -w / 2));
  [-w * 0.25, -w * 0.75].forEach((z) => { g.add(box(0.1, 1.2, 1.1, 0x2c3a5a, 0.3, 2.0, z)); g.add(box(0.12, 1.36, 1.26, 0xffffff, 0.27, 2.0, z)); });
  // porch + awning
  g.add(box(2.0, 0.25, w + 0.2, C.woodDark, 1.1, 0.12, -w / 2));
  const awn = box(2.2, 0.14, w + 0.2, rng() > 0.5 ? 0xc0392b : 0x7a4a24, 1.2, 3.0, -w / 2); awn.rotation.z = -0.25; g.add(awn);
  [0.15, w - 0.15].forEach((z) => g.add(box(0.14, 3.0, 0.14, C.woodDark, 2.1, 1.5, -z)));
  shadows(g, true, true);
  return { group: g, length: w };
}

function waterTower(rng) {
  const g = new THREE.Group();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => g.add(box(0.25, 5, 0.25, C.woodDark, x, 2.5, z - 1.5)));
  g.add(cylinder(1.8, 2.6, 0xb5763a, 0, 6.2, -1.5));
  for (let y = 5.2; y < 7.5; y += 0.8) g.add(cylinder(1.83, 0.1, 0x444444, 0, y, -1.5));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.3, 16), toon(0x8a3a2a)); roof.position.set(0, 8.1, -1.5); g.add(roof);
  return { group: shadows(g), length: 4 };
}

function headframe() {
  const g = new THREE.Group();
  const legA = box(0.35, 10, 0.35, C.woodDark, -1.4, 5, -1.5); legA.rotation.z = -0.12; g.add(legA);
  const legB = box(0.35, 10, 0.35, C.woodDark, 1.4, 5, -1.5); legB.rotation.z = 0.12; g.add(legB);
  for (let y = 2; y < 9; y += 2.2) g.add(box(3.2 - y * 0.2, 0.25, 0.3, C.wood, 0, y, -1.5));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 24), toon(0x444a55)); wheel.position.set(0, 9.6, -1.5); g.add(wheel);
  g.add(box(2.2, 0.08, 0.08, 0x444a55, 0, 9.6, -1.5));
  const gear = new THREE.Mesh(gearGeo, toon(0xffc21a)); gear.scale.setScalar(3); gear.position.set(0, 7, -1.3); g.add(gear);
  g.userData.spinners = [[gear, 'z', 1], [wheel, 'z', -2]];
  return { group: shadows(g), length: 4 };
}

function cactus(rng) {
  const g = new THREE.Group();
  const h = 2 + rng() * 2;
  g.add(mesh(G.cap(0.35, h), toon(0x3a9d4a), 0, h / 2 + 0.3, 0));
  const arm = (s, y) => { const a = new THREE.Group(); a.position.set(s * 0.35, y, 0); const h1 = mesh(G.cap(0.22, 0.5), toon(0x3a9d4a), s * 0.4, 0, 0); h1.rotation.z = Math.PI / 2; a.add(h1); a.add(mesh(G.cap(0.22, 0.8), toon(0x3a9d4a), s * 0.7, 0.45, 0)); g.add(a); };
  arm(-1, h * 0.5); if (rng() > 0.4) arm(1, h * 0.7);
  return { group: shadows(g), length: 2 };
}

function crates(rng) {
  const g = new THREE.Group();
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    if (rng() > 0.5) g.add(cylinder(0.45, 1.1, 0x8a4f22, rng() * 2, 0.55, -i * 1.0));
    else { const b = box(1, 1, 1, 0xc08a4a, rng() * 2, 0.5, -i * 1.1); b.rotation.y = rng(); g.add(b); }
  }
  return { group: shadows(g), length: n * 1.1 };
}

function westPole() {
  const g = new THREE.Group();
  g.add(box(0.2, 7, 0.2, C.woodDark, 0, 3.5, 0));
  g.add(box(2.4, 0.18, 0.18, C.woodDark, 0, 6.6, 0));
  return { group: shadows(g), length: 0.5 };
}

function westPiece(rng, side) {
  const r = rng();
  let p;
  if (r < 0.52) p = storefront(rng, side);
  else if (r < 0.6) p = waterTower(rng);
  else if (r < 0.66) p = headframe();
  else if (r < 0.84) p = cactus(rng);
  else p = crates(rng);
  return p;
}

// =====================================================================
// GROUND, SKY, BACKDROP
// =====================================================================

// =====================================================================
// shared helpers for zones
// =====================================================================
export const glow = (color, intensity = 1.2) => toon(color, { emissive: color, emissiveIntensity: intensity });
export const basic = (color) => new THREE.MeshBasicMaterial({ color });

export function skyTex(top, mid, bottom) {
  return canvasTexture(4, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
export function trackTex(base, specks, tie, tieHi) {
  const t = canvasTexture(128, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { c.fillStyle = specks[i % specks.length]; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    for (let y = 0; y < h; y += 64) { c.fillStyle = tie; c.fillRect(6, y + 18, w - 12, 26); c.fillStyle = tieHi; c.fillRect(6, y + 18, w - 12, 8); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function groundTex(draw) {
  const t = canvasTexture(256, 256, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function speckle(base, specks, n = 900, size = 4) {
  return (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { c.fillStyle = specks[i % specks.length]; c.fillRect(Math.random() * w, Math.random() * h, size, size * 0.8); }
  };
}
export function clouds(group, rand, color = 0xffffff, count = 10) {
  const mat = new THREE.MeshBasicMaterial({ color, fog: false });
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(G.sphere, mat); const r = 4 + rand() * 5; s.scale.set(r * 1.4, r, r); s.position.set(j * 6 - 9, rand() * 3, 0); g.add(s); }
    g.position.set((rand() - 0.5) * 260, 45 + rand() * 30, -200 - rand() * 80);
    group.add(g);
  }
}
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// =====================================================================
// ZONE 1 – OLD WEST MINING TOWN
// =====================================================================
function westBackdrop() {
  const grp = new THREE.Group();
  const mesaMat = toon(0xd9774a), capMat = toon(0xb85a35);
  const rand = mulberry(7);
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const g = new THREE.Group();
    const r = 10 + rand() * 18, h = 8 + rand() * 16;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 7), mesaMat); m.position.y = h / 2; g.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 1.2, 7), capMat); c.position.y = h; g.add(c);
    g.position.set(side * (40 + rand() * 80), -1, -150 - rand() * 120);
    grp.add(g);
  }
  clouds(grp, rand);
  return grp;
}

// =====================================================================
// ZONE 2 – CRYSTAL MINES (underground)
// =====================================================================
const CRYSTAL = [0x4ff3ff, 0xff5ad9, 0xa66bff, 0x6bff9e];
export const rockGeo = new THREE.DodecahedronGeometry(1, 0);
const crystalGeo = new THREE.OctahedronGeometry(1, 0);
rockGeo.userData.keep = crystalGeo.userData.keep = true;

function rockWall(rng) {
  const g = new THREE.Group();
  const len = 5 + rng() * 3;
  for (let i = 0; i < 6; i++) {
    const r = 1.4 + rng() * 2.2;
    const m = new THREE.Mesh(rockGeo, toon(pick(rng, [0x5a4a6a, 0x4a3d5a, 0x6b5878])));
    m.scale.set(r, r * (1 + rng()), r); m.rotation.set(rng() * 3, rng() * 3, 0);
    m.position.set(-r * 0.6 - rng() * 2, r * 0.7 + (i % 2) * 3, -rng() * len);
    g.add(m);
  }
  return { group: shadows(g, true, true), length: len };
}
function crystalCluster(rng) {
  const g = new THREE.Group();
  const col = pick(rng, CRYSTAL);
  const n = 3 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const h = 1 + rng() * 2.6;
    const m = new THREE.Mesh(crystalGeo, glow(col, 0.9));
    m.scale.set(0.35 + rng() * 0.25, h, 0.35 + rng() * 0.25);
    m.position.set((rng() - 0.5) * 1.8, h * 0.6, -rng() * 1.8);
    m.rotation.set((rng() - 0.5) * 0.7, rng() * 3, (rng() - 0.5) * 0.7);
    g.add(m);
  }
  const base = new THREE.Mesh(rockGeo, toon(0x4a3d5a)); base.scale.set(1.3, 0.6, 1.3); g.add(base);
  return { group: g, length: 2.5 };
}
function orePile(rng) {
  const g = new THREE.Group();
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.3, 7), toon(0x6b5878)); pile.position.y = 0.65; g.add(pile);
  for (let i = 0; i < 8; i++) g.add(ball(0.22, i % 2 ? C.gold : 0xffe27a, (rng() - 0.5) * 1.6, 0.3 + rng() * 0.7, (rng() - 0.5) * 1.4));
  const lamp = new THREE.Group();
  lamp.add(box(0.12, 2.4, 0.12, C.woodDark, 0, 1.2, 0));
  lamp.add(ball(0.22, 0xffd26a, 0, 2.5, 0)).children.at(-1).material = glow(0xffc23a, 1.5);
  lamp.position.set(1.5, 0, -0.5); g.add(lamp);
  return { group: shadows(g), length: 3 };
}
function mineSupport() {
  // timber frame spanning all three tracks, with a hanging lantern
  const g = new THREE.Group();
  [-4.4, 4.4].forEach((x) => g.add(box(0.5, 7.8, 0.5, C.woodDark, x, 3.9, 0)));
  g.add(box(9.8, 0.6, 0.6, C.wood, 0, 7.6, 0));
  [-3.6, 3.6].forEach((x) => { const b = box(0.3, 1.8, 0.3, C.woodDark, x, 6.9, 0); b.rotation.z = x > 0 ? 0.7 : -0.7; g.add(b); });
  g.add(box(0.04, 0.8, 0.04, 0x333333, 0, 6.9, 0));
  const l = new THREE.Mesh(G.sphere, glow(0xffc23a, 1.6)); l.scale.setScalar(0.28); l.position.set(0, 6.4, 0); g.add(l);
  return { group: shadows(g), length: 0.6, span: true };
}
function minesPiece(rng) {
  const r = rng();
  if (r < 0.45) return rockWall(rng);
  if (r < 0.8) return crystalCluster(rng);
  return orePile(rng);
}
function minesBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(11);
  // a low cave ceiling with stalactites, plus huge glowing crystals in the distance
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon(0x2a1d38));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 14, -150); grp.add(ceil);
  for (let i = 0; i < 70; i++) {
    const h = 2 + rand() * 6;
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.6 + rand(), h, 6), toon(0x3d2d50));
    s.rotation.x = Math.PI; s.position.set((rand() - 0.5) * 70, 14 - h / 2, -20 - rand() * 200);
    grp.add(s);
  }
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(crystalGeo, glow(pick(rand, CRYSTAL), 1.4));
    const h = 8 + rand() * 14;
    m.scale.set(2 + rand() * 2, h, 2 + rand() * 2);
    m.position.set((i % 2 ? 1 : -1) * (22 + rand() * 40), h * 0.4, -80 - rand() * 120);
    m.rotation.z = (rand() - 0.5) * 0.5;
    grp.add(m);
  }
  return grp;
}

// =====================================================================
// ZONE 3 – VICTORIAN FACTORY
// =====================================================================
let brickTexCache;
function brickTex() {
  if (!brickTexCache) {
    brickTexCache = canvasTexture(128, 128, (c, w, h) => {
      c.fillStyle = '#d8cfc4'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) {
        c.fillStyle = ['#b5452e', '#a33d29', '#c45236'][(x + y * 3 + 9) % 3];
        c.fillRect(x * 32 + (y % 2) * 16 + 2, y * 16 + 2, 28, 12);
      }
    });
    brickTexCache.wrapS = brickTexCache.wrapT = THREE.RepeatWrapping;
  }
  return brickTexCache;
}
const brickMats = new Map();
function brickMat(rx, ry) {   // cached so long runs don't keep making new textures
  rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
  const k = rx + 'x' + ry;
  if (!brickMats.has(k)) {
    const t = brickTex().clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    brickMats.set(k, new THREE.MeshToonMaterial({ map: t, gradientMap: toon(0).gradientMap }));
  }
  return brickMats.get(k);
}
function brickBuilding(rng, side) {
  const g = new THREE.Group();
  const w = 6 + rng() * 3, h = 6 + rng() * 4, d = 6;
  const b = new THREE.Mesh(G.box, brickMat(d / 2, h / 2)); b.scale.set(d, h, w); b.position.set(-d / 2, h / 2, -w / 2); g.add(b);
  // lit arched windows in rows
  const winMat = glow(0xffc96a, 0.6);
  for (let y = 1.6; y < h - 1; y += 2.4) for (let z = 1; z < w - 0.6; z += 1.8) {
    const win = new THREE.Mesh(G.box, winMat); win.scale.set(0.1, 1.3, 0.8); win.position.set(0.02, y, -z); g.add(win);
    g.add(box(0.14, 0.18, 1.0, 0xe8e0d0, 0.04, y + 0.75, -z));
  }
  // sawtooth roof
  for (let z = 0; z < w; z += 2) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.3, d, 3), toon(0x4a4f5a));
    r.rotation.z = Math.PI / 2; r.position.set(-d / 2, h + 0.5, -z - 1); g.add(r);
  }
  const sign = signPlane(pick(rng, ['GEARWORKS', 'STEAM & CO.', 'COGS LTD.', 'BOILER WORKS', 'PICKLE MFG.', 'IRONWORKS']), Math.min(w - 1, 4.5), 1, '#2b2b33', '#ffd23a');
  sign.rotation.y = Math.PI / 2; sign.position.set(0.12, h - 0.8, -w / 2); g.add(sign);
  shadows(g, true, true);
  return { group: g, length: w };
}
function smokestack(rng) {
  const g = new THREE.Group();
  const h = 12 + rng() * 6;
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, h, 16), brickMat(3, h / 2)); s.position.set(-1.5, h / 2, -1.5); g.add(s);
  [0.3, 0.6, 0.95].forEach((f) => g.add(cylinder(1.35 - f * 0.4, 0.3, 0x2b2b33, -1.5, h * f, -1.5)));
  const puffs = new THREE.Group(); puffs.position.set(-1.5, h + 1, -1.5);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(G.sphere, toon(0xb8b4b0)); p.scale.setScalar(1 + i * 0.4); p.position.set(i * 0.8, i * 1.6, 0); puffs.add(p); }
  g.add(puffs);
  g.userData.puffs = puffs;
  return { group: shadows(g), length: 3 };
}
function gearWall(rng) {
  const g = new THREE.Group();
  g.add(box(0.6, 7, 7, 0x5a5f6a, -0.5, 3.5, -3.5));
  const spinners = [];
  [[4.2, 3.4, 2.6, 1], [2.2, 5.6, 1.5, -1.73], [6.0, 1.4, 1.3, -2]].forEach(([y, z, sc, sp], i) => {
    const m = new THREE.Mesh(gearGeo, toon(i === 0 ? 0xd98a3a : 0xc9a36a));
    m.scale.setScalar(sc * 2.2); m.rotation.y = Math.PI / 2; m.position.set(0, y, -z);
    const holder = new THREE.Group(); holder.add(m); g.add(holder);
    spinners.push([m, 'z', sp]);
  });
  g.userData.spinners = spinners;
  return { group: shadows(g), length: 7.5 };
}
function pipes(rng) {
  const g = new THREE.Group();
  const len = 6 + rng() * 4;
  [1.2, 2.4].forEach((y, i) => {
    const p = cylinder(0.3, len, i ? 0x3f8a6a : 0xc0703a, -0.6, y, -len / 2); p.rotation.x = Math.PI / 2; g.add(p);
    for (let z = 0.5; z < len; z += 2) { g.add(box(0.5, 0.9, 0.2, 0x444a55, -0.6, y - 0.4, -z)); }
  });
  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 6, 16), toon(0xe8392b)); valve.position.set(-0.2, 2.4, -len / 2); valve.rotation.y = Math.PI / 2; g.add(valve);
  return { group: shadows(g), length: len };
}
function gasLamp() {
  const g = new THREE.Group();
  g.add(box(0.16, 4.2, 0.16, 0x22252c, 0, 2.1, 0));
  g.add(box(0.5, 0.12, 0.5, 0x22252c, 0, 4.25, 0));
  const l = new THREE.Mesh(G.box, glow(0xffd27a, 1.5)); l.scale.set(0.4, 0.55, 0.4); l.position.y = 4.6; g.add(l);
  g.add(new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.35, 4), toon(0x22252c))).children.at(-1).position.y = 5.05;
  return { group: shadows(g), length: 0.5 };
}
function factoryPiece(rng, side) {
  const r = rng();
  if (r < 0.45) return brickBuilding(rng, side);
  if (r < 0.6) return smokestack(rng);
  if (r < 0.75) return gearWall(rng);
  return pipes(rng);
}
function factoryBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(23);
  const sil = toon(0x7a4a5a);
  for (let i = 0; i < 26; i++) {
    const w = 8 + rand() * 16, h = 10 + rand() * 25;
    const b = box(w, h, 8, 0x7a4a5a, (i % 2 ? 1 : -1) * (30 + rand() * 90), h / 2, -130 - rand() * 130); grp.add(b);
    if (rand() > 0.4) { const s = cylinder(1.2, 18, 0x6a3d4d, b.position.x + (rand() - 0.5) * w, h + 9, b.position.z); grp.add(s); }
  }
  clouds(grp, rand, 0xd9b0a0, 8);
  return grp;
}

// =====================================================================
// ZONE 4 – DINOSAUR PARK
// =====================================================================
export function palm(rng) {
  const g = new THREE.Group();
  const n = 6 + Math.floor(rng() * 3);
  let x = 0, y = 0;
  const lean = (rng() - 0.5) * 0.25;
  for (let i = 0; i < n; i++) {
    const s = cylinder(0.28 - i * 0.015, 1.0, i % 2 ? 0x9a6a3a : 0x8a5a2e, x, y + 0.5, -1);
    s.rotation.z = lean; g.add(s);
    x -= Math.sin(lean) * 1.0; y += Math.cos(lean) * 0.98;
  }
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Group(); leaf.position.set(x, y, -1); leaf.rotation.y = (i / 7) * Math.PI * 2;
    const l = box(3.2, 0.08, 0.7, i % 2 ? 0x3fae4a : 0x58c45a, 1.5, -0.4, 0); l.rotation.z = -0.35; leaf.add(l);
    g.add(leaf);
  }
  for (let i = 0; i < 3; i++) g.add(ball(0.2, 0x6b4a2a, x + Math.cos(i * 2) * 0.3, y - 0.2, -1 + Math.sin(i * 2) * 0.3));
  return { group: shadows(g), length: 2.5 };
}
export function ferns(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.6 + rng() * 0.5, 1.2 + rng(), 5), toon(pick(rng, [0x3fae4a, 0x2e8f3e, 0x6bcf5a])));
    f.position.set(rng() * 2, 0.6, -rng() * 2.5); g.add(f);
  }
  if (rng() > 0.5) { // a big dino egg
    const e = ball(0.6, 0xf2e6c8, 1, 0.75, -1); e.scale.set(0.6, 0.8, 0.6); g.add(e);
    [[0.2, 0.2], [-0.25, -0.1], [0.1, -0.35]].forEach(([a, b]) => g.add(ball(0.1, 0x8fd16a, 1 + a * 0.6, 0.75 + b * 0.8, -0.45)));
  }
  return { group: shadows(g), length: 3 };
}
export function dinoStatue(rng) {
  const g = new THREE.Group();
  const col = pick(rng, [0x5fc46a, 0xf29b3a, 0x6aa8f2, 0xd96ab8]);
  const body = ball(1, col, -2, 3, -3); body.scale.set(1.8, 1.6, 3.2); g.add(body);
  [[-0.9, -1.6], [0.9, -1.6], [-0.9, 1.6], [0.9, 1.6]].forEach(([x, z]) => g.add(mesh(G.cap(0.45, 2.2), toon(col), -2 + x, 1.3, -3 + z)));
  // long neck rising toward the track, head looking at the runner
  let y = 3.6, z = -0.3, x = -1.6;
  for (let i = 0; i < 6; i++) { g.add(ball(0.55 - i * 0.04, col, x, y, z)); y += 0.75; z += 0.35; x += 0.15; }
  const head = ball(0.65, col, x, y, z + 0.2); head.scale.set(0.6, 0.55, 0.9); g.add(head);
  [-0.18, 0.18].forEach((dx) => g.add(ball(0.08, 0x22140c, x + dx + 0.15, y + 0.15, z + 0.55)));
  // tail
  for (let i = 0; i < 6; i++) g.add(ball(0.7 - i * 0.1, col, -2 - i * 0.1, 2.8 - i * 0.3, -6.2 - i * 0.8));
  // back spots
  for (let i = 0; i < 5; i++) g.add(ball(0.3, 0xffffff, -2 + (rng() - 0.5), 4.4, -1.6 - i * 0.7)).children.at(-1).material = toon(0xffe27a);
  return { group: shadows(g), length: 9 };
}
export function parkFence(rng) {
  const g = new THREE.Group();
  const len = 6;
  for (let z = 0; z < len; z += 1.5) g.add(box(0.2, 1.6, 0.2, C.woodDark, 0, 0.8, -z));
  [0.6, 1.2].forEach((y) => g.add(box(0.1, 0.18, len, C.wood, 0, y, -len / 2)));
  const sign = signPlane(pick(rng, ['DINO PARK', 'DO NOT FEED', 'RAPTOR RIDE', 'T-REX ZONE', 'FOSSIL DIG']), 3, 0.8, '#2e8f3e', '#fff6c8');
  sign.rotation.y = Math.PI / 2; sign.position.set(0.15, 2.0, -len / 2); g.add(sign);
  g.add(box(0.14, 2.6, 0.14, C.woodDark, 0, 1.3, -len / 2 + 1.4)); g.add(box(0.14, 2.6, 0.14, C.woodDark, 0, 1.3, -len / 2 - 1.4));
  return { group: shadows(g), length: len, faceTrack: true };
}
export function tikiTorch() {
  const g = new THREE.Group();
  g.add(box(0.18, 3.6, 0.18, 0xc9a36a, 0, 1.8, 0));
  g.add(cylinder(0.25, 0.5, 0x8a5a2e, 0, 3.7, 0));
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 8), basic(0xffa21a)); f.position.y = 4.25; f.userData.noOutline = true; g.add(f);
  g.userData.flame = f;
  return { group: g, length: 0.5 };
}
function dinoPiece(rng, side) {
  const r = rng();
  if (r < 0.35) return palm(rng);
  if (r < 0.6) return ferns(rng);
  if (r < 0.78) return dinoStatue(rng);
  return parkFence(rng);
}
export function dinoBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(31);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(8, 40, 50, 12), toon(0x7a5a4a)); v.position.set(-60, 24, -230); grp.add(v);
  const lava = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 2, 12), basic(0xff6a1a)); lava.position.set(-60, 49, -230); grp.add(lava);
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0x9a8a8a, fog: false })); p.scale.setScalar(6 + i * 2); p.position.set(-60 + i * 4, 58 + i * 8, -230); grp.add(p); }
  for (let i = 0; i < 16; i++) {
    const r = 15 + rand() * 25;
    const h = new THREE.Mesh(G.sphere, toon(pick(rand, [0x3f9e4a, 0x4fb35a, 0x2e8040])));
    h.scale.set(r, r * 0.5, r); h.position.set((i % 2 ? 1 : -1) * (35 + rand() * 90), 0, -120 - rand() * 150); grp.add(h);
  }
  clouds(grp, rand);
  return grp;
}

// =====================================================================
// ZONE 5 – FUTURISTIC AMUSEMENT PARK (night)
// =====================================================================
const NEON = [0xff3df2, 0x3df2ff, 0xfff23d, 0x7a3dff, 0x3dff8a];
function neonTower(rng) {
  const g = new THREE.Group();
  const h = 8 + rng() * 10, w = 2 + rng() * 2;
  g.add(box(w, h, w, 0x1e1640, -w / 2 - 0.5, h / 2, -w / 2));
  const col = pick(rng, NEON);
  for (let y = 1.5; y < h; y += 1.6) { const s = new THREE.Mesh(G.box, basic(col)); s.scale.set(w + 0.1, 0.12, w + 0.1); s.position.set(-w / 2 - 0.5, y, -w / 2); g.add(s); }
  const top = new THREE.Mesh(G.sphere, basic(pick(rng, NEON))); top.scale.setScalar(w * 0.45); top.position.set(-w / 2 - 0.5, h + w * 0.3, -w / 2); g.add(top);
  return { group: g, length: w + 1 };
}
function ferrisWheel(rng) {
  const g = new THREE.Group();
  const wheel = new THREE.Group(); wheel.position.set(-6, 11, -6);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(9, 0.25, 8, 48), basic(0xff3df2)));
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(6, 0.15, 8, 40), basic(0x3df2ff)));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = box(0.12, 9, 0.12, 0xd8d8ff, Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0); sp.rotation.z = a + Math.PI / 2; wheel.add(sp);
    const cab = box(1.1, 1.1, 1.1, NEON[i % NEON.length], Math.cos(a) * 9, Math.sin(a) * 9 - 0.8, 0); wheel.add(cab);
  }
  wheel.rotation.y = Math.PI / 2;
  g.add(wheel);
  [-1, 1].forEach((s) => { const l = box(0.4, 12, 0.4, 0x8a8aa8, -6, 5.5, -6 + s * 2); l.rotation.x = s * 0.3; g.add(l); });
  g.userData.spinners = [[wheel, 'x', 0.3]];
  return { group: g, length: 14 };
}
function coasterLoop(rng) {
  const g = new THREE.Group();
  const loop = new THREE.Mesh(new THREE.TorusGeometry(4, 0.3, 8, 40), basic(pick(rng, NEON)));
  loop.rotation.y = Math.PI / 2; loop.position.set(-4, 5, -5); g.add(loop);
  const rail = box(0.3, 0.3, 14, 0xd8d8ff, -4, 1.1, -5); g.add(rail);
  for (let z = -11; z <= 1; z += 3) g.add(box(0.25, 1.1, 0.25, 0x8a8aa8, -4, 0.55, z));
  return { group: g, length: 11 };
}
function kiosk(rng) {
  const g = new THREE.Group();
  const col = pick(rng, NEON);
  g.add(cylinder(1.2, 2.2, 0xeeeeff, -1.2, 1.1, -1.2));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), basic(col)); dome.position.set(-1.2, 2.2, -1.2); g.add(dome);
  const sign = signPlane(pick(rng, ['ROBO SNACKS', 'LASER TAG', 'ZERO-G CAFE', 'ARCADE', 'HOVER RIDES']), 2.4, 0.6, '#1e1640', '#3df2ff');
  sign.rotation.y = Math.PI / 2; sign.position.set(0.05, 1.7, -1.2); g.add(sign);
  return { group: g, length: 3, faceTrack: true };
}
function neonArch() {
  const g = new THREE.Group();
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.16, 8, 40, Math.PI), basic(0x3df2ff)); arch.position.y = 2.6; g.add(arch);
  const arch2 = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.1, 8, 40, Math.PI), basic(0xff3df2)); arch2.position.y = 2.6; g.add(arch2);
  [-4.95, 4.95].forEach((x) => g.add(box(0.4, 2.6, 0.4, 0x8a8aa8, x, 1.3, 0)));
  return { group: g, length: 0.5, span: true };
}
function futurePiece(rng, side) {
  const r = rng();
  if (r < 0.45) return neonTower(rng);
  if (r < 0.58) return ferrisWheel(rng);
  if (r < 0.7) return coasterLoop(rng);
  return kiosk(rng);
}
function futureBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(41);
  for (let i = 0; i < 40; i++) {
    const w = 5 + rand() * 10, h = 15 + rand() * 45;
    const b = box(w, h, 6, 0x231a4a, (i % 2 ? 1 : -1) * (25 + rand() * 110), h / 2, -140 - rand() * 120); grp.add(b);
    const s = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: pick(rand, NEON), fog: false })); s.scale.set(w + 0.2, 0.5, 6.2); s.position.set(b.position.x, h * (0.5 + rand() * 0.45), b.position.z); grp.add(s);
  }
  const starGeo = new THREE.BufferGeometry();
  const pts = []; for (let i = 0; i < 400; i++) pts.push((rand() - 0.5) * 500, 40 + rand() * 120, -150 - rand() * 150);
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  grp.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, fog: false })));
  return grp;
}

// =====================================================================
// TUNNEL between zones – the name of the next zone over the entrance
// =====================================================================
export const TUNNEL_LEN = 30;
export function buildTunnel(zone) {
  const g = new THREE.Group();
  const L = TUNNEL_LEN;
  const stone = toon(zone.portal || 0x8a7a6a), dark = toon(0x2a2230);
  // walls and roof (inside is dark)
  [-5.2, 5.2].forEach((x) => { const w = new THREE.Mesh(G.box, dark); w.scale.set(1, 8, L); w.position.set(x, 4, -L / 2); g.add(w); });
  const roof = new THREE.Mesh(G.box, dark); roof.scale.set(11.4, 1, L); roof.position.set(0, 8.3, -L / 2); g.add(roof);
  // entrance portal
  [-5.6, 5.6].forEach((x) => g.add(box(1.8, 10, 1.6, zone.portal || 0x8a7a6a, x, 5, 0.3)));
  g.add(box(13, 2.6, 1.8, zone.portal || 0x8a7a6a, 0, 9.6, 0.3));
  const sign = signPlane(zone.name.toUpperCase(), 9, 1.7, zone.signBg || '#7a3e1c', zone.signFg || '#ffe7a8');
  sign.position.set(0, 9.7, 1.25); g.add(sign);
  // stripes of lights along the ceiling inside
  const lightMat = glow(zone.tunnelLight || 0xffd27a, 1.4);
  for (let z = -3; z > -L; z -= 5) { const l = new THREE.Mesh(G.box, lightMat); l.scale.set(8, 0.15, 0.5); l.position.set(0, 7.75, z); g.add(l); }
  // exit portal
  [-5.6, 5.6].forEach((x) => g.add(box(1.8, 10, 1.6, zone.portal || 0x8a7a6a, x, 5, -L)));
  g.add(box(13, 2.6, 1.8, zone.portal || 0x8a7a6a, 0, 9.6, -L));
  return { group: shadows(g, true, true), length: L, span: true };
}

// =====================================================================
// THE ZONES
// =====================================================================
export const ZONES = [
  {
    id: 'west', name: 'Old West Town',
    sky: () => skyTex('#2f8fe8', '#7cc8ff', '#ffe3b0'),
    fog: [0xffe3b0, 70, 175], hemi: [0xbfe4ff, 0xd9a066, 1.6], sun: 2.4,
    track: () => trackTex('#8a6a4a', ['#7a5a3c', '#9c7c58'], '#6b3f1d', '#8a5428'),
    ground: () => groundTex(speckle('#f0c27a', ['#e8b468', '#f6d092', '#dca45e'])),
    trainColors: [0xe8392b, 0x1f9ed6, 0xffb81c, 0x3dbb5c, 0x8c4fd6, 0xff7a1a],
    piece: westPiece, pole: westPole, poleGap: 18, backdrop: westBackdrop,
    portal: 0xb5763a, signBg: '#7a3e1c',
  },
  {
    id: 'mines', name: 'Crystal Mines',
    sky: () => skyTex('#140a22', '#2a1640', '#4a2a6a'),
    fog: [0x2a1640, 35, 125], hemi: [0x9a7aff, 0x3a2a4a, 1.7], sun: 1.2,
    track: () => trackTex('#4a3d4a', ['#3a2f3a', '#5a4a5a'], '#5a3418', '#7a4a24'),
    ground: () => groundTex(speckle('#3d3248', ['#4a3d5a', '#2e2638', '#6b4aa8', '#2fb8c8'], 700, 4)),
    trainColors: [0x6b4aa8, 0x2fb8c8, 0xd94aa8, 0x8a8a9a, 0xffb81c],
    piece: minesPiece, pole: mineSupport, poleGap: 14, backdrop: minesBackdrop,
    portal: 0x5a4a6a, signBg: '#2a1640', signFg: '#4ff3ff', tunnelLight: 0x4ff3ff,
  },
  {
    id: 'factory', name: 'Gearworks Factory',
    sky: () => skyTex('#6a4a7a', '#e89a6a', '#ffd2a0'),
    fog: [0xe8a27a, 55, 165], hemi: [0xffd2b0, 0x8a6a5a, 1.5], sun: 2.0,
    track: () => trackTex('#6a6a70', ['#5a5a60', '#7a7a80'], '#3a2a22', '#5a4030'),
    ground: () => groundTex((c, w, h) => {
      c.fillStyle = '#8a8580'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        c.fillStyle = ['#9a948e', '#7a7570', '#a8a29a'][(x + y * 2) % 3];
        c.beginPath(); c.ellipse(x * 32 + 16 + (y % 2) * 8, y * 32 + 16, 13, 12, 0, 0, 7); c.fill();
      }
    }),
    trainColors: [0x2b2b33, 0x8a3a2a, 0x3f8a6a, 0xc0703a, 0x4a5a8a],
    piece: factoryPiece, pole: gasLamp, poleGap: 16, backdrop: factoryBackdrop,
    portal: 0xa33d29, signBg: '#2b2b33', signFg: '#ffd23a',
  },
  {
    id: 'dino', name: 'Dinosaur Park',
    sky: () => skyTex('#1fa8e0', '#8ee0ff', '#e8fff0'),
    fog: [0xcff3e6, 60, 170], hemi: [0xc8f0ff, 0x6ab84a, 1.6], sun: 2.4,
    track: () => trackTex('#7a6a4a', ['#6a5a3c', '#8c7c58'], '#5a3418', '#7a4a24'),
    ground: () => groundTex(speckle('#6cc04a', ['#5ab03a', '#7fd05a', '#4a9a30', '#ffe27a'], 1200, 4)),
    trainColors: [0x3dbb5c, 0xffb81c, 0xe8392b, 0x1f9ed6, 0xf29b3a],
    piece: dinoPiece, pole: tikiTorch, poleGap: 15, backdrop: dinoBackdrop,
    portal: 0x6a8a4a, signBg: '#2e8f3e', signFg: '#fff6c8',
  },
  {
    id: 'future', name: 'Future Park',
    sky: () => skyTex('#0a0420', '#2a0f4a', '#b03d9a'),
    fog: [0x2a0f4a, 45, 150], hemi: [0xb0a0ff, 0x4a2a6a, 1.5], sun: 1.3,
    track: () => trackTex('#2a2a40', ['#3a3a55', '#22223a'], '#3df2ff', '#a8faff'),
    ground: () => groundTex((c, w, h) => {
      c.fillStyle = '#17123a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ff3df2'; c.lineWidth = 3;
      for (let i = 0; i <= w; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    }),
    trainColors: [0xeeeeff, 0xff3df2, 0x3df2ff, 0x7a3dff, 0xfff23d],
    piece: futurePiece, pole: neonArch, poleGap: 20, backdrop: futureBackdrop,
    portal: 0x4a3d8a, signBg: '#1e1640', signFg: '#3df2ff', tunnelLight: 0xff3df2,
  },
];
