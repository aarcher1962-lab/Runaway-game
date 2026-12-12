// INDIANA FINN – an outdoor adventure runner. Run the trails, and at every new area
// the run stops for a challenge: target range, fishing, a hunt, or clay pigeons.
import { THREE, toon, outline, shadows, mesh, mulberry, C, G, box, ball, cylinder, pivot, signPlane, signTex } from '../runaway/parts.js';
import { buildKid, buildRamp, buildTrain, buildPowerup, powerupIcon, POWERUP_INFO } from '../runaway/theme.js';
import { buildTunnel, skyTex, trackTex, groundTex, speckle, clouds, pick, glow, basic, rockGeo, tikiTorch } from '../runaway/zones.js';
import { buildLog, buildBranch, rockPillar, mossyRock, canyonBackdrop } from '../greysen/theme.js';
import { snowPine, snowBackdrop, iceCrystals } from '../kami/theme.js';
import { runChallenge, challengeFor } from './challenges.js';

const HAIR = 0x5a3418, EYES = 0x3d8ef0, BLAZE = 0xff6a1a;
// tall and slender: a bit narrower, a bit taller than the other boys
const base = { hair: HAIR, eyes: EYES, tufts: true, build: [0.92, 1.12, 0.92] };
const OUTFITS = {
  finn: { ...base, torso: 0x6b7a3a, sleeve: 0xd9c8a0, front: 0x8a9a4a, pants: 0x8a7a5a, shoe: 0x6b4a2a, hat: 'bucket', hatColor: 0x7a8a4a, hatBand: BLAZE,
    pack: 'bag', packColor: BLAZE },
  hunter: { ...base, torso: BLAZE, sleeve: 0x5a6a3a, front: BLAZE, pants: 0x5a6a3a, shoe: 0x4a3a2a, hat: 'blazecap', hatColor: BLAZE, pack: 'bag', packColor: 0x5a6a3a },
  explorer: { ...base, torso: 0xd9c8a0, sleeve: 0xd9c8a0, front: 0xc8b890, pants: 0x8a6a4a, shoe: 0x5a3418, hat: 'pith', hatColor: 0xf2e8d0, pack: 'bag', packColor: 0x8a6a4a, scarf: 0xe8392b },
};
const CHARACTERS = [
  { id: 'finn', name: 'Finn', blurb: 'Fishing vest and bucket hat', cost: 0, color: '#6b7a3a' },
  { id: 'hunter', name: 'Blaze Orange Finn', blurb: 'Ready for deer season', cost: 1000, color: '#ff6a1a' },
  { id: 'explorer', name: 'Explorer Finn', blurb: 'Pith helmet for lost ruins', cost: 2000, color: '#d9c8a0' },
];

// ---------------- grizzly bear (chaser) ----------------
function buildBear() {
  const root = new THREE.Group();
  const col = 0x7a4a2a, dark = 0x5a3418, muzzle = 0xc8a070;
  const hips = pivot(0, 1.3, 0); root.add(hips);
  const body = ball(1, col, 0, 0.2, 0.2); body.scale.set(0.9, 0.85, 1.3); hips.add(body);
  hips.add(ball(0.55, col, 0, 0.75, -0.4));                         // shoulder hump
  const head = pivot(0, 0.75, -1.0); hips.add(head);
  head.add(ball(0.55, col, 0, 0, -0.1));
  const snout = ball(0.3, muzzle, 0, -0.12, -0.55); snout.scale.set(0.3, 0.24, 0.34); head.add(snout);
  head.add(ball(0.09, 0x1a1020, 0, -0.04, -0.86));
  [-0.32, 0.32].forEach((x) => { head.add(ball(0.17, col, x, 0.42, 0.05)); head.add(ball(0.09, muzzle, x, 0.42, -0.04)); });
  [-0.2, 0.2].forEach((x) => { head.add(ball(0.1, 0xffffff, x, 0.15, -0.45)); head.add(ball(0.05, 0x1a1020, x, 0.15, -0.53)); });
  const legs = [[-0.5, -0.6], [0.5, -0.6], [-0.5, 0.9], [0.5, 0.9]].map(([x, z]) => {
    const p = pivot(x, -0.1, z); hips.add(p);
    p.add(mesh(G.cap(0.26, 0.6), toon(col), 0, -0.55, 0));
    p.add(box(0.4, 0.18, 0.5, dark, 0, -1.05, -0.08));
    return p;
  });
  outline(root, 0.06); shadows(root, true, false);
  root.scale.setScalar(0.8);
  let phase = 0;
  return {
    group: root,
    animate(dt, speed) {
      phase += dt * (4 + speed * 0.25);
      const s = Math.sin(phase);
      legs[0].rotation.x = s * 0.7; legs[3].rotation.x = s * 0.7; legs[1].rotation.x = -s * 0.7; legs[2].rotation.x = -s * 0.7;
      hips.position.y = 1.3 + Math.abs(Math.cos(phase)) * 0.15;
      head.rotation.x = Math.sin(phase * 2) * 0.08;
    },
  };
}

// ---------------- bald eagle (companion) ----------------
function buildEagle() {
  const root = new THREE.Group();
  const bob = new THREE.Group(); root.add(bob);
  const body = ball(0.25, 0x5a3418, 0, 0, 0); body.scale.set(0.22, 0.22, 0.36); bob.add(body);
  bob.add(ball(0.17, 0xffffff, 0, 0.12, 0.25));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), toon(0xffc21a)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.1, 0.45); bob.add(beak);
  [-0.07, 0.07].forEach((x) => bob.add(ball(0.03, 0x1a1020, x, 0.17, 0.39)));
  const tail = box(0.22, 0.04, 0.2, 0xffffff, 0, 0, -0.42); bob.add(tail);
  const wings = [-1, 1].map((sx) => {
    const w = pivot(sx * 0.15, 0.05, 0); bob.add(w);
    const m = box(0.7, 0.05, 0.3, 0x5a3418, sx * 0.4, 0, 0); w.add(m);
    w.add(box(0.2, 0.04, 0.28, 0x3a2414, sx * 0.82, 0, 0));
    return w;
  });
  outline(root, 0.025); shadows(root, true, false);
  return {
    group: root,
    animate() {
      const t = performance.now() / 1000;
      bob.position.y = Math.sin(t * 2.5) * 0.12;
      const f = Math.sin(t * 6) * 0.45;
      wings[0].rotation.z = f; wings[1].rotation.z = -f;
    },
  };
}

// ---------------- obstacles ----------------
let tackleMats = null;
function buildTackleCrate() {
  const g = new THREE.Group();
  tackleMats = tackleMats || [toon(0x6b7a3a), toon(0x6b7a3a), toon(0x7a8a4a), toon(0x6b7a3a), new THREE.MeshToonMaterial({ map: signTex('BAIT & TACKLE', '#6b7a3a', '#fff6c8') }), toon(0x6b7a3a)];
  const c = new THREE.Mesh(G.box, tackleMats); c.scale.set(1.8, 1.4, 2.2); c.position.set(0, 0.7, -1.1); g.add(c);
  [-0.86, 0.86].forEach((x) => g.add(box(0.06, 1.42, 0.12, 0x3a3a2a, x, 0.7, -0.02)));
  // a canoe paddle and a coil of rope on top
  const pad = new THREE.Group(); pad.add(box(0.06, 0.06, 1.4, 0x9a6a3a, 0, 0, 0)); pad.add(box(0.22, 0.04, 0.45, 0x9a6a3a, 0, 0, 0.8));
  pad.position.set(-0.3, 1.45, -1.1); pad.rotation.y = 0.4; g.add(pad);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 6, 16), toon(0xd9c8a0)); rope.rotation.x = Math.PI / 2; rope.position.set(0.45, 1.45, -1.5); g.add(rope);
  return shadows(g);
}

let coinTemplate = null;
function buildCoin() {
  if (!coinTemplate) {
    coinTemplate = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xffc21a, emissive: 0x7a4a00, emissiveIntensity: 0.5, gradientMap: toon(0).gradientMap });
    const c = new THREE.Mesh(G.cyl, mat); c.scale.set(0.36, 0.08, 0.36); c.rotation.x = Math.PI / 2; coinTemplate.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 20), toon(0xd99a12)); ring.geometry.userData.keep = true; coinTemplate.add(ring);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 5), toon(0xd99a12)); star.rotation.x = Math.PI / 2; star.geometry.userData.keep = true; coinTemplate.add(star);
  }
  return coinTemplate.clone();
}

// ---------------- scenery (LEFT side, facing +x) ----------------
function pineTree(rng) {
  const g = new THREE.Group();
  const h = 1 + rng() * 0.6;
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.9 - i * 0.4) * h, 2 * h, 9), toon(i % 2 ? 0x2e6a4a : 0x3a7a4a)); c.position.set(-1.6, (1.6 + i * 1.3) * h, -1.6); g.add(c); }
  g.add(cylinder(0.25, 1.2, 0x6a4a3a, -1.6, 0.6, -1.6));
  return { group: shadows(g), length: 3.2 };
}
function logCabin(rng) {
  const g = new THREE.Group();
  const w = 5, d = 4.5;
  for (let y = 0.25; y < 3; y += 0.5) { const l = cylinder(0.25, w, y % 1 ? 0x9a6a3a : 0x8a5a2e, -d / 2, y, -w / 2); l.rotation.x = Math.PI / 2; g.add(l); }
  g.add(box(d, 3, w - 0.2, 0x8a5a2e, -d / 2, 1.5, -w / 2));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, w + 0.6, 3), toon(0x4a5a3a)); roof.rotation.x = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.set(-d / 2, 3.9, -w / 2); g.add(roof);
  g.add(box(0.1, 1.8, 1.0, 0x5a3418, 0.02, 0.9, -w / 2));
  g.add(box(0.1, 0.8, 0.9, 0xffd27a, 0.02, 1.8, -w / 2 + 1.6)).children.at(-1).material = glow(0xffd27a, 0.6);
  g.add(cylinder(0.3, 1.6, 0x7a7a7a, -d + 0.6, 4.2, -0.8));    // stone chimney
  const s = signPlane(pick(rng, ['RANGER STATION', 'BAIT SHOP', 'HUNTING LODGE', 'TRAIL HEAD']), 3.4, 0.6, '#5a3418', '#ffe7a8'); s.rotation.y = Math.PI / 2; s.position.set(0.1, 2.6, -w / 2); g.add(s);
  return { group: shadows(g, true, true), length: w };
}
function deerStand(rng) {
  const g = new THREE.Group();
  g.add(cylinder(0.35, 9, 0x6a4a3a, -1.4, 4.5, -1.2));
  for (let i = 0; i < 3; i++) g.add(ball(1.2, 0x2e6a4a, -1.4 + (i - 1) * 0.8, 8 + i * 0.4, -1.2));
  g.add(box(1.4, 0.15, 1.4, 0x7a5a3a, -0.6, 4.4, -1.2));
  g.add(box(1.4, 0.6, 0.08, BLAZE, -0.6, 4.8, -0.52));
  for (let y = 0.5; y < 4.4; y += 0.5) g.add(box(0.5, 0.07, 0.07, 0x5a4a3a, 0.1, y, -1.2));
  [-0.15, 0.35].forEach((z) => g.add(box(0.07, 4.4, 0.07, 0x5a4a3a, 0.1, 2.2, -1.2 + z - 0.1)));
  return { group: shadows(g), length: 2.5 };
}
function campsite(rng) {
  const g = new THREE.Group();
  const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.6, 2.6, 3), toon(pick(rng, [BLAZE, 0x3d8ef0, 0xffc21a]))); tent.rotation.z = Math.PI / 2; tent.rotation.y = Math.PI / 2; tent.position.set(-2.2, 0.8, -1.4); g.add(tent);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(ball(0.15, 0x8a8a8a, -0.6 + Math.cos(a) * 0.45, 0.1, -1.2 + Math.sin(a) * 0.45)); }
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 8), basic(0xff8a1a)); fire.position.set(-0.6, 0.4, -1.2); fire.userData.noOutline = true; g.add(fire);
  g.userData.flame = fire;
  return { group: shadows(g), length: 3.5 };
}
function trailPiece(rng) {
  const r = rng();
  if (r < 0.45) return pineTree(rng);
  if (r < 0.62) return logCabin(rng);
  if (r < 0.78) return deerStand(rng);
  if (r < 0.9) return campsite(rng);
  return mossyRock(rng);
}
function trailSign(rng) {
  const g = new THREE.Group();
  g.add(box(0.15, 2.2, 0.15, 0x6a4a3a, 0, 1.1, 0));
  const s = signPlane(pick(rng, ['TRAIL ↑', 'LAKE ↑', 'CAMP ↑', 'LOOKOUT ↑']), 1.4, 0.45, '#5a3418', '#ffe7a8'); s.rotation.y = Math.PI / 2; s.position.set(0.1, 2.0, 0); g.add(s);
  return { group: shadows(g), length: 0.5 };
}
function mountainsBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(131);
  for (let i = 0; i < 14; i++) {
    const r = 18 + rand() * 25, h = 30 + rand() * 40;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), toon(i % 2 ? 0x6a7a8a : 0x7a8a9a)); m.position.set((i % 2 ? 1 : -1) * (40 + rand() * 90), h / 2 - 2, -160 - rand() * 120); grp.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, h * 0.35, 7), toon(0xffffff)); cap.position.set(m.position.x, h - 2 - h * 0.175, m.position.z); grp.add(cap);
  }
  for (let i = 0; i < 40; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(2.5, 9, 7), toon(0x2e5a3e)); t.position.set((i % 2 ? 1 : -1) * (20 + rand() * 60), 4, -70 - rand() * 90); grp.add(t); }
  clouds(grp, rand, 0xffffff, 8);
  return grp;
}

function dockCanoe(rng) {
  const g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.04, 24), toon(0x3a8ab0)); water.scale.z = 1.4; water.position.set(-3, 0.03, -2.5); g.add(water);
  g.add(box(1.2, 0.15, 3.4, 0x9a6a3a, -1.2, 0.35, -2.5));
  [[-0.7, -1], [-1.7, -1], [-0.7, -4], [-1.7, -4]].forEach(([x, z]) => g.add(cylinder(0.1, 0.8, 0x6a4a3a, x, 0.2, z)));
  const canoe = ball(1, pick(rng, [0xe8392b, 0x3dbb5c, 0xffc21a]), -3.2, 0.2, -2.5); canoe.scale.set(0.45, 0.22, 1.7); g.add(canoe);
  for (let i = 0; i < 4; i++) { g.add(box(0.05, 1.4, 0.05, 0x6a8a3a, -0.3, 0.7, -i * 0.5 - 0.3)); g.add(mesh(G.cap(0.07, 0.3), toon(0x6b4a2a), -0.3, 1.4, -i * 0.5 - 0.3)); }
  return { group: g, length: 5 };
}
function lakePiece(rng) {
  const r = rng();
  if (r < 0.4) return dockCanoe(rng);
  if (r < 0.8) return pineTree(rng);
  return campsite(rng);
}
function lakeBackdrop() {
  const grp = mountainsBackdrop();
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), toon(0x3a8ab0)); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 0.05, -120); grp.add(lake);
  return grp;
}

function ruinBlocks(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const s = 0.8 + rng() * 0.8; const b = box(s, s, s, pick(rng, [0x9a9a7a, 0x8a8a6a, 0xa8a888]), -1 - rng() * 2, s / 2 + (i > 2 ? 0.9 : 0), -rng() * 3); b.rotation.y = rng(); g.add(b); }
  g.add(box(0.9, 0.3, 0.9, 0x4fb35a, -1.6, 1.9, -1.2));
  return { group: shadows(g, true, true), length: 3.5 };
}
function stonePillar(rng) {
  const g = new THREE.Group();
  const h = 3 + rng() * 4;
  g.add(cylinder(0.6, h, 0xa8a888, -1.2, h / 2, -1));
  g.add(box(1.6, 0.4, 1.6, 0x9a9a7a, -1.2, h + 0.2, -1));
  for (let i = 0; i < 4; i++) g.add(box(0.05, h * 0.7, 0.05, 0x3fae4a, -0.6, h * 0.55, -1 + (i - 1.5) * 0.3));    // vines
  return { group: shadows(g), length: 2 };
}
function stoneHead(rng) {
  const g = new THREE.Group();
  const s = 1.2 + rng() * 0.5;
  g.add(box(2 * s, 2.6 * s, 1.8 * s, 0x8a8a6a, -2 * s, 1.3 * s, -1.2 * s));
  [-0.45, 0.45].forEach((z) => { g.add(box(0.2, 0.35 * s, 0.5 * s, 0x2a2a1a, -1 * s + 0.02, 1.7 * s, -1.2 * s + z * s)); });   // eyes
  g.add(box(0.3, 0.7 * s, 0.4 * s, 0x7a7a5a, -0.9 * s, 1.2 * s, -1.2 * s));           // nose
  g.add(box(0.15, 0.2 * s, 1.0 * s, 0x2a2a1a, -1 * s + 0.02, 0.6 * s, -1.2 * s));     // mouth
  g.add(box(2.1 * s, 0.4 * s, 1.9 * s, 0x4fb35a, -2 * s, 2.7 * s, -1.2 * s));         // moss cap
  return { group: shadows(g, true, true), length: 2.4 * s };
}
function ruinsPiece(rng) {
  const r = rng();
  if (r < 0.35) return ruinBlocks(rng);
  if (r < 0.65) return stonePillar(rng);
  if (r < 0.85) return stoneHead(rng);
  return pineTree(rng);
}
function ruinsBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(141);
  for (let i = 0; i < 6; i++) grp.add(box(60 - i * 9, 6, 60 - i * 9, i % 2 ? 0x9a9a7a : 0x8a8a6a, 0, 3 + i * 6, -240));      // step pyramid
  grp.add(box(10, 8, 10, 0x7a7a5a, 0, 40, -240));
  for (let i = 0; i < 30; i++) { const r = 6 + rand() * 8; grp.add(ball(r, rand() > 0.5 ? 0x2e8040 : 0x3f9e4a, (i % 2 ? 1 : -1) * (25 + rand() * 90), r * 0.4, -100 - rand() * 150)); }
  clouds(grp, rand, 0xffffff, 6);
  return grp;
}

function riverRocks(rng) {
  const g = new THREE.Group();
  const river = new THREE.Mesh(G.box, toon(0x3a9ad0)); river.scale.set(3, 0.05, 6); river.position.set(-2.5, 0.03, -3); g.add(river);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(rockGeo, toon(0xc0603a)); const s = 0.3 + rng() * 0.6; m.scale.setScalar(s); m.position.set(-1.5 - rng() * 2, s * 0.4, -rng() * 6); g.add(m); }
  for (let i = 0; i < 5; i++) { const f = box(0.6, 0.04, 0.2, 0xffffff, -1.5 - rng() * 2, 0.08, -rng() * 6); g.add(f); }   // white water
  return { group: g, length: 6 };
}
function canyonPiece(rng) {
  const r = rng();
  if (r < 0.5) return rockPillar(rng);
  if (r < 0.8) return riverRocks(rng);
  return pineTree(rng);
}
function woodPost() {
  const g = new THREE.Group();
  g.add(cylinder(0.15, 2.2, 0x6a4a3a, 0, 1.1, 0));
  g.add(cylinder(0.2, 0.15, 0x5a3418, 0, 2.2, 0));
  return { group: shadows(g), length: 0.5 };
}

function summitPiece(rng) {
  const r = rng();
  if (r < 0.55) return snowPine(rng);
  if (r < 0.8) return iceCrystals(rng);
  return mossyRock(rng);
}

// ---------------- zones ----------------
const TIMBER = [0x6b4a2a, 0x3a6a3a, BLAZE, 0x8a3a2a, 0x3d6aa8];
const ZONES = [
  { id: 'trail', name: 'Pine Ridge Trail', sky: () => skyTex('#3a90e0', '#9ad4ff', '#f0f8e0'), fog: [0xd8ecd8, 60, 170], hemi: [0xd8f0ff, 0x6a8a4a, 1.6], sun: 2.3,
    track: () => trackTex('#7a6a4a', ['#6a5a3c', '#8c7c58'], '#4a2a14', '#6a3a1e'), ground: () => groundTex(speckle('#6a9a4a', ['#5a8a3a', '#7aaa5a', '#8a7a4a', '#c8a870'], 1200, 5)),
    trainColors: TIMBER, piece: trailPiece, pole: trailSign, poleGap: 24, backdrop: mountainsBackdrop, portal: 0x6a4a3a, signBg: '#5a3418', signFg: '#ffe7a8' },
  { id: 'lake', name: 'Lakeside', sky: () => skyTex('#2a80d0', '#8acaff', '#fff0d0'), fog: [0xc8e4f0, 60, 170], hemi: [0xd8f0ff, 0x5a8a6a, 1.6], sun: 2.3,
    track: () => trackTex('#8a7a5a', ['#7a6a4a', '#9a8a6a'], '#5a3418', '#7a4a24'), ground: () => groundTex(speckle('#7aaa5a', ['#6a9a4a', '#8aba6a', '#c8b88a'], 1100, 5)),
    trainColors: TIMBER, piece: lakePiece, pole: tikiTorch, poleGap: 18, backdrop: lakeBackdrop, portal: 0x5a6a7a, signBg: '#2a5a8a', signFg: '#ffffff' },
  { id: 'ruins', name: 'Lost Temple Ruins', sky: () => skyTex('#2a7a6a', '#a8d8a0', '#ffe8b0'), fog: [0xc8d8a8, 45, 155], hemi: [0xe8ffd8, 0x5a7a3a, 1.6], sun: 2.0,
    track: () => trackTex('#8a8a6a', ['#7a7a5a', '#9a9a7a', '#4fb35a'], '#5a5a3a', '#7a7a5a'), ground: () => groundTex((c, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = ['#9a9a7a', '#8a8a6a', '#a8a888', '#6a9a4a'][(x * 3 + y * 5) % 4]; c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } }),
    trainColors: [0x8a6a3a, 0x6a7a3a, 0xc0703a], piece: ruinsPiece, pole: tikiTorch, poleGap: 15, backdrop: ruinsBackdrop, portal: 0x8a8a6a, signBg: '#5a5a3a', signFg: '#ffd23a', tunnelLight: 0xff8a1a },
  { id: 'canyon', name: 'Canyon Rapids', sky: () => skyTex('#3a8ae8', '#9ad0ff', '#ffe0b0'), fog: [0xffd8a8, 60, 170], hemi: [0xffe8c8, 0xc0703a, 1.6], sun: 2.4,
    track: () => trackTex('#9a7a5a', ['#8a6a4a', '#aa8a6a'], '#6b3f1d', '#8a5428'), ground: () => groundTex(speckle('#d9985a', ['#c8884a', '#e8a86a', '#b8784a'], 1000, 4)),
    trainColors: TIMBER, piece: canyonPiece, pole: woodPost, poleGap: 18, backdrop: canyonBackdrop, portal: 0xc0603a, signBg: '#8a4f22', signFg: '#ffe7a8' },
  { id: 'summit', name: 'Snowy Summit', sky: () => skyTex('#5a9ae8', '#c8e4ff', '#ffffff'), fog: [0xe0f0ff, 50, 160], hemi: [0xffffff, 0xa8c8e8, 1.7], sun: 2.2,
    track: () => trackTex('#c8d8e8', ['#b8c8d8', '#e8f0ff'], '#6a5a4a', '#8a7a6a'), ground: () => groundTex(speckle('#f4f8ff', ['#e0ecf8', '#ffffff', '#c8dcf0'], 900, 5)),
    trainColors: TIMBER, piece: summitPiece, pole: woodPost, poleGap: 18, backdrop: snowBackdrop, portal: 0x8a9ab0, signBg: '#3d6aa8', signFg: '#ffffff', tunnelLight: 0x8ae8ff },
];

const POWERUPS = {
  magnet: { ...POWERUP_INFO.magnet, label: 'Coin Magnet' },
  boots: { ...POWERUP_INFO.boots, label: 'Hiking Boots' },
  x2: { ...POWERUP_INFO.x2 },
  shield: { ...POWERUP_INFO.shield, label: 'Eagle Shield' },
};

export const FinnTheme = {
  id: 'finlee',
  title: 'Indiana Finn',
  currency: 'Coins',
  roofName: 'timber-car roofs',
  powerups: POWERUPS,
  characters: CHARACTERS,
  zones: ZONES,
  zoneLength: 700,          // a challenge stop comes up about every 40 seconds
  tunnelLength: 30,
  missionEase: 0.85,
  difficulty: { startSpeed: 13, maxSpeed: 30, accel: 0.09, minGap: 21, movingTrainsAfter: 30, doubleTrains: 0.3, maxHurdles: 3 },
  chaserOffset: { x: 1.6, z: 3.2, caught: 1.8 },
  // an original heroic adventure march: oom-pah bass under a bold, rising tune
  music: {
    bpm: 132, bassWave: 'triangle', leadWave: 'sawtooth', leadVol: 0.06, leadLen: 1.6, leadEvery: 1,
    bass: [65.4, 0, 98, 0, 65.4, 0, 98, 0, 87.3, 0, 130.8, 0, 98, 0, 123.5, 0],
    lead: [392, 0, 0, 392, 523, 0, 0, 0, 587, 0, 659, 0, 0, 0, 0, 0,
           698, 0, 0, 659, 587, 0, 523, 0, 587, 0, 0, 0, 0, 0, 0, 0,
           392, 0, 0, 392, 523, 0, 0, 0, 659, 0, 784, 0, 0, 0, 0, 0,
           880, 0, 784, 0, 698, 0, 659, 0, 587, 0, 523, 0, 0, 0, 0, 0],
  },
  // every new area: stop the run for a challenge
  challenge: (n, ctx) => runChallenge(challengeFor(n), ctx),
  buildTunnel,
  buildPlayer: (id) => buildKid(OUTFITS[id] || OUTFITS.finn),
  buildCompanion: buildEagle,
  buildChaser: buildBear,
  buildObstacle(kind, opts = {}) {
    switch (kind) {
      case 'barrier': return buildLog();
      case 'beam': return buildBranch();
      case 'cart': return buildTackleCrate();
      case 'train': return buildTrain(opts.length, opts.color, opts.engine, { car: 'TIMBER LINE', engine: 'MOUNTAIN EXPRESS', bg: '#3a2a1a', fg: '#ffd23a' });
      case 'ramp': return buildRamp(opts.length, opts.height);
    }
  },
  buildCollectible: buildCoin,
  buildPowerup,
  powerupIcon,
};
