// GREYSEN'S GAUNTLET – a dinosaur-park dash, with a (friendly-looking) T-rex on your heels.
// Built on the same engine as Abel's Alley. Tuned gentler for a 5-year-old.
import { THREE, toon, outline, shadows, mesh, mulberry, C, G, box, ball, cylinder, pivot, signPlane, signTex } from '../runaway/parts.js';
import { buildKid, buildRamp, buildTrain, buildPowerup, powerupIcon, POWERUP_INFO } from '../runaway/theme.js';
import {
  buildTunnel, skyTex, trackTex, groundTex, speckle, clouds, palm, ferns, dinoStatue, parkFence, tikiTorch,
  dinoBackdrop, pick, glow, basic, rockGeo,
} from '../runaway/zones.js';

const HAIR = 0xb08a4a;      // brownish blond
const EYES = 0x3d8ef0;      // big blue eyes

// ---------------- runners ----------------
const OUTFITS = {
  greysen: { torso: 0x6b9e3a, sleeve: 0x6b9e3a, front: 0xd9b77a, pants: 0xc9a36a, shoe: 0x7a4a24, hair: HAIR, hat: 'none',
    pack: 'bag', packColor: 0xff8a1a, shorts: true, shortSleeves: true, eyes: EYES, bigEyes: true, dimples: true, scale: 0.88 },
  dinosuit: { torso: 0x4fb35a, sleeve: 0x4fb35a, front: 0xc8f0a0, pants: 0x4fb35a, shoe: 0x4fb35a, hair: HAIR, hat: 'dinohood',
    hatColor: 0x4fb35a, tail: 0x4fb35a, pack: 'none', eyes: EYES, bigEyes: true, dimples: true, scale: 0.88 },
  ranger: { torso: 0xd9b77a, sleeve: 0xd9b77a, front: 0x8a6a3a, pants: 0x6b5a3a, shoe: 0x5a3418, hair: HAIR, hat: 'cowboy',
    hatColor: 0x6b8e3a, pack: 'bag', packColor: 0x6b8e3a, scarf: 0xff8a1a, eyes: EYES, bigEyes: true, dimples: true, scale: 0.88 },
};
const CHARACTERS = [
  { id: 'greysen', name: 'Greysen', blurb: 'Dino explorer', cost: 0, color: '#6b9e3a' },
  { id: 'dinosuit', name: 'Dino Suit Greysen', blurb: 'Roar! A dinosaur suit with a tail', cost: 600, color: '#4fb35a' },
  { id: 'ranger', name: 'Ranger Greysen', blurb: 'Park ranger hat and scarf', cost: 1200, color: '#d9b77a' },
];

// ---------------- the T-rex (chaser) ----------------
function buildTrex() {
  const root = new THREE.Group();
  const col = 0x5f9e3a, belly = 0xc8e08a, dark = 0x3f7a2a;
  const hips = pivot(0, 2.0, 0); root.add(hips);
  const body = ball(1, col, 0, 0.2, 0.1); body.scale.set(0.95, 0.95, 1.4); body.rotation.x = -0.35; hips.add(body);
  const bel = ball(1, belly, 0, 0.05, -0.35); bel.scale.set(0.7, 0.75, 0.9); bel.rotation.x = -0.35; hips.add(bel);
  for (let i = 0; i < 5; i++) hips.add(ball(0.18, dark, 0, 1.05 - i * 0.1, 0.5 - i * 0.35 + 0.3));      // back bumps
  const tail = pivot(0, 0.1, 1.2); hips.add(tail);
  for (let i = 0; i < 7; i++) tail.add(ball(0.6 - i * 0.075, col, 0, -i * 0.12, i * 0.42));
  // head on a neck
  const head = pivot(0, 1.0, -1.1); hips.add(head);
  const skull = ball(1, col, 0, 0.25, -0.45); skull.scale.set(0.62, 0.55, 0.95); head.add(skull);
  head.add(ball(0.2, dark, -0.18, 0.62, -0.75)); head.add(ball(0.2, dark, 0.18, 0.62, -0.75));       // brow ridges
  [-0.3, 0.3].forEach((x) => { head.add(ball(0.17, 0xffffff, x, 0.5, -0.62)); head.add(ball(0.09, 0x22140c, x * 1.05, 0.5, -0.74)); head.add(ball(0.03, 0xffffff, x * 1.05 + 0.03, 0.54, -0.82)); });
  [-0.1, 0.1].forEach((x) => head.add(ball(0.04, 0x22140c, x, 0.42, -1.36)));                     // nostrils
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), toon(0xffffff)); t.rotation.x = Math.PI; t.position.set(-0.3 + i * 0.12, -0.02, -1.0 - Math.abs(i - 2.5) * -0.04); head.add(t); }
  const jaw = pivot(0, -0.05, -0.2); head.add(jaw);
  const j = ball(1, belly, 0, -0.12, -0.55); j.scale.set(0.5, 0.18, 0.8); jaw.add(j);
  // tiny arms
  [-1, 1].forEach((s) => { const a = mesh(G.cap(0.08, 0.3), toon(col), s * 0.55, 0.1, -1.0); a.rotation.x = -0.9; hips.add(a); });
  // legs
  const legs = [-1, 1].map((s) => {
    const p = pivot(s * 0.55, -0.1, 0.1); hips.add(p);
    const thigh = ball(0.5, col, 0, -0.3, 0); thigh.scale.set(0.45, 0.65, 0.55); p.add(thigh);
    p.add(mesh(G.cap(0.2, 0.7), toon(col), 0, -1.05, 0.15));
    p.add(box(0.5, 0.25, 0.75, dark, 0, -1.72, -0.15));
    [-0.15, 0, 0.15].forEach((x) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), toon(0xffffff)); c.rotation.x = -Math.PI / 2; c.position.set(x, -1.78, -0.6); p.add(c); });
    return p;
  });
  outline(root, 0.06); shadows(root, true, false);
  root.scale.setScalar(0.72);
  let phase = 0;
  return {
    group: root,
    animate(dt, speed) {
      phase += dt * (4 + speed * 0.22);
      const s = Math.sin(phase);
      legs[0].rotation.x = s * 0.8; legs[1].rotation.x = -s * 0.8;
      hips.position.y = 2.0 + Math.abs(Math.cos(phase)) * 0.18;
      head.rotation.x = Math.sin(phase * 2) * 0.08;
      jaw.rotation.x = 0.15 + Math.max(0, Math.sin(phase * 0.7)) * 0.45;
      tail.rotation.y = Math.sin(phase) * 0.25;
    },
  };
}

// ---------------- baby pterodactyl (companion) ----------------
function buildPtero() {
  const root = new THREE.Group();
  const bob = new THREE.Group(); root.add(bob);
  const col = 0xff8a3a;
  const body = ball(0.25, col, 0, 0, 0); body.scale.set(0.2, 0.2, 0.32); bob.add(body);
  const head = ball(0.2, col, 0, 0.18, 0.12); head.scale.setScalar(0.19); bob.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 8), toon(0xffc21a)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.15, 0.38); bob.add(beak);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 6), toon(0xe8392b)); crest.rotation.x = -1.2; crest.position.set(0, 0.28, -0.05); bob.add(crest);
  [-0.08, 0.08].forEach((x) => { bob.add(ball(0.05, 0xffffff, x, 0.23, 0.27)); bob.add(ball(0.025, 0x22140c, x, 0.23, 0.31)); });
  const wings = [-1, 1].map((sx) => {
    const w = pivot(sx * 0.15, 0.03, 0); bob.add(w);
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 3), toon(0xffb070)); m.rotation.z = -sx * Math.PI / 2; m.scale.set(1, 1, 0.15); m.position.x = sx * 0.35; w.add(m);
    return w;
  });
  outline(root, 0.025); shadows(root, true, false);
  return {
    group: root,
    animate() {
      const t = performance.now() / 1000;
      bob.position.y = Math.sin(t * 4) * 0.1;
      const f = Math.sin(t * 12) * 0.6;
      wings[0].rotation.z = -f; wings[1].rotation.z = f;
    },
  };
}

// ---------------- obstacles ----------------
export function buildLog() {   // jump over
  const g = new THREE.Group();
  const log = cylinder(0.45, 2.1, 0x8a5428, 0, 0.45, -0.3); log.rotation.z = Math.PI / 2; g.add(log);
  [-1.06, 1.06].forEach((x) => { const e = cylinder(0.4, 0.04, 0xe8c08a, x, 0.45, -0.3); e.rotation.z = Math.PI / 2; g.add(e); });
  [[-0.5, 0xe8392b], [0.3, 0xffc21a]].forEach(([x, c]) => {   // mushrooms
    g.add(cylinder(0.06, 0.18, 0xfff3d6, x, 0.98, -0.3));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(c)); cap.position.set(x, 1.05, -0.3); g.add(cap);
  });
  g.add(ball(0.2, 0x3fae4a, 0.7, 0.85, -0.3)).children.at(-1).scale.set(0.3, 0.12, 0.25);
  return shadows(g);
}
let duckMats = null;
export function buildBranch() {   // slide under
  const g = new THREE.Group();
  [-1.15, 1.15].forEach((x) => g.add(cylinder(0.22, 3.2, 0x7a4a24, x, 1.6, -0.2)));
  const bar = cylinder(0.28, 2.7, 0x8a5428, 0, 2.0, -0.2); bar.rotation.z = Math.PI / 2; g.add(bar);
  for (let i = 0; i < 6; i++) g.add(ball(0.3, i % 2 ? 0x3fae4a : 0x2e8f3e, -1.1 + i * 0.45, 2.35, -0.2 + (i % 2) * 0.1));
  duckMats = duckMats || [toon(0x222222), toon(0x222222), toon(0x222222), toon(0x222222), new THREE.MeshToonMaterial({ map: signTex('DUCK!', '#ffcc1a', '#2a1a0a') }), toon(0x7a4a24)];
  const sign = new THREE.Mesh(G.box, duckMats); sign.scale.set(1.8, 0.62, 0.12); sign.position.set(0, 1.45, -0.2); g.add(sign);
  [-0.4, 0.5].forEach((x) => g.add(box(0.05, 0.8, 0.05, 0x3fae4a, x, 1.55, -0.1)));            // vines
  return shadows(g);
}
let crateMats = null;
function buildCrate() {    // jump on top
  const g = new THREE.Group();
  crateMats = crateMats || [toon(0xc08a4a), toon(0xc08a4a), toon(0xd9a05a), toon(0xc08a4a), new THREE.MeshToonMaterial({ map: signTex('DINO FOOD', '#c08a4a', '#5a3418') }), toon(0xc08a4a)];
  const c = new THREE.Mesh(G.box, crateMats); c.scale.set(1.8, 1.4, 2.2); c.position.set(0, 0.7, -1.1); g.add(c);
  [-0.85, 0.85].forEach((x) => g.add(box(0.1, 1.42, 2.22, 0x8a5a2e, x, 0.7, -1.1)));
  // a giant cartoon bone on top
  const bone = new THREE.Group(); bone.position.set(0, 1.55, -1.1); bone.rotation.y = 0.5;
  bone.add(cylinder(0.1, 1.0, 0xfff6e0, 0, 0, 0)).children.at(-1).rotation.z = Math.PI / 2;
  [-0.5, 0.5].forEach((x) => { bone.add(ball(0.14, 0xfff6e0, x, 0.08, 0)); bone.add(ball(0.14, 0xfff6e0, x, -0.08, 0)); });
  g.add(bone);
  return shadows(g);
}

// dino egg collectible: one template, cloned so meshes share geometry and materials
let eggTemplate = null;
function buildEgg() {
  if (!eggTemplate) {
    eggTemplate = new THREE.Group();
    const shell = new THREE.Mesh(G.sphere, new THREE.MeshToonMaterial({ color: 0xfff1cc, emissive: 0x806020, emissiveIntensity: 0.35, gradientMap: toon(0).gradientMap }));
    shell.scale.set(0.3, 0.4, 0.3); eggTemplate.add(shell);
    const spot = toon(0x4fb35a);
    [[0.2, 0.1, 0.18], [-0.15, -0.08, 0.22], [0.05, 0.22, 0.2], [-0.1, 0.15, -0.22], [0.18, -0.15, -0.15]].forEach(([x, y, z]) => {
      const m = new THREE.Mesh(G.sphere, spot); m.scale.setScalar(0.07); m.position.set(x, y, z); eggTemplate.add(m);
    });
  }
  return eggTemplate.clone();
}

// ---------------- zone scenery (built for the LEFT side, facing +x) ----------------
function ticketHut(rng) {
  const g = new THREE.Group();
  g.add(box(2.6, 2.4, 2.6, 0xd9b77a, -1.6, 1.2, -1.3));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.6, 6), toon(0xc9a36a)); roof.position.set(-1.6, 3.2, -1.3); g.add(roof);
  g.add(box(0.1, 1.0, 1.6, 0x5a3418, -0.28, 1.4, -1.3));
  const s = signPlane(pick(rng, ['TICKETS', 'SNACKS', 'GIFT SHOP', 'DINO TOURS', 'FOSSILS']), 2.2, 0.55, '#2e8f3e', '#fff6c8');
  s.rotation.y = Math.PI / 2; s.position.set(-0.24, 2.2, -1.3); g.add(s);
  return { group: shadows(g, true, true), length: 3 };
}
function gatePiece(rng) {
  const r = rng();
  if (r < 0.3) return parkFence(rng);
  if (r < 0.55) return ticketHut(rng);
  if (r < 0.8) return palm(rng);
  return dinoStatue(rng);
}

function bigLeaves(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const l = box(0.1, 0.05, 1, i % 2 ? 0x3fae4a : 0x2e8f3e, 0, 0, 0);
    const p = pivot(-0.5, 0.2, -1); p.rotation.set(0, (i / 6) * Math.PI * 2, 0.9); l.scale.set(0.9, 0.05, 2.2); l.position.x = -1; p.add(l); g.add(p);
  }
  return { group: shadows(g), length: 2.5 };
}
export function mossyRock(rng) {
  const g = new THREE.Group();
  const r = 1 + rng();
  const m = new THREE.Mesh(rockGeo, toon(0x7a7a6a)); m.scale.set(r, r * 0.7, r); m.position.set(-r, r * 0.5, -r); g.add(m);
  const moss = new THREE.Mesh(rockGeo, toon(0x4fb35a)); moss.scale.set(r * 0.9, r * 0.3, r * 0.9); moss.position.set(-r, r * 0.95, -r); g.add(moss);
  return { group: shadows(g), length: r * 2 };
}
function junglePiece(rng) {
  const r = rng();
  if (r < 0.35) return palm(rng);
  if (r < 0.55) return ferns(rng);
  if (r < 0.7) return bigLeaves(rng);
  if (r < 0.88) return dinoStatue(rng);
  return mossyRock(rng);
}
function vineArch() {
  const g = new THREE.Group();
  [-4.6, 4.6].forEach((x) => g.add(cylinder(0.35, 7, 0x7a4a24, x, 3.5, 0)));
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.14, 8, 32, Math.PI), toon(0x3fae4a)); arch.position.y = 3.2; g.add(arch);
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; g.add(ball(0.35, i % 2 ? 0x3fae4a : 0x2e8f3e, Math.cos(a) * 4.6, 3.2 + Math.sin(a) * 4.6, 0)); }
  return { group: shadows(g), length: 0.8, span: true };
}

function lavaRock(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const r = 0.8 + rng() * 1.4;
    const m = new THREE.Mesh(rockGeo, toon(0x3a2a2a)); m.scale.set(r, r * (0.8 + rng() * 0.6), r); m.position.set(-r - rng() * 1.5, r * 0.6, -i * 1.6); m.rotation.set(rng(), rng(), 0); g.add(m);
    const crack = new THREE.Mesh(G.box, glow(0xff6a1a, 1.2)); crack.scale.set(0.05, r * 0.9, 0.08); crack.position.set(-0.05 - rng() * 0.3, r * 0.6, -i * 1.6); crack.rotation.z = rng() - 0.5; g.add(crack);
  }
  return { group: shadows(g), length: 4.5 };
}
function lavaPool(rng) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.05, 20), basic(0xff7a1a)); p.scale.z = 1.6; p.position.set(-1.6, 0.04, -2); g.add(p);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 6, 20), toon(0x3a2a2a)); rim.rotation.x = Math.PI / 2; rim.scale.y = 1.6; rim.position.set(-1.6, 0.08, -2); g.add(rim);
  [[-1.2, -1.5], [-2, -2.6]].forEach(([x, z]) => g.add(new THREE.Mesh(G.sphere, basic(0xffd23a))).children.at(-1).position.set(x, 0.12, z));
  g.children.slice(-2).forEach((b) => b.scale.setScalar(0.18));
  return { group: g, length: 4 };
}
function steamVent(rng) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.4, 8), toon(0x4a3a3a)); c.position.set(-1.4, 0.7, -1.2); g.add(c);
  const puffs = new THREE.Group(); puffs.position.set(-1.4, 1.5, -1.2);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(G.sphere, toon(0xd8d0c8)); p.scale.setScalar(0.5 + i * 0.2); puffs.add(p); }
  g.add(puffs); g.userData.puffs = puffs;
  return { group: shadows(g), length: 2.5 };
}
function volcanoPiece(rng) {
  const r = rng();
  if (r < 0.45) return lavaRock(rng);
  if (r < 0.7) return lavaPool(rng);
  return steamVent(rng);
}
function hotSign(rng) {
  const g = new THREE.Group();
  g.add(box(0.15, 2.4, 0.15, 0x5a3418, 0, 1.2, 0));
  const s = signPlane(pick(rng, ['HOT!', 'LAVA!', 'CAREFUL!']), 1.3, 0.6, '#ffcc1a', '#8a1a0a'); s.rotation.y = Math.PI / 2; s.position.set(0.1, 2.2, 0); g.add(s);
  return { group: shadows(g), length: 0.5 };
}
function volcanoBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(53);
  [[-50, -220, 1.2], [70, -260, 0.9]].forEach(([x, z, sc]) => {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(9 * sc, 45 * sc, 55 * sc, 12), toon(0x3a2a2a)); v.position.set(x, 27 * sc, z); grp.add(v);
    const lava = new THREE.Mesh(new THREE.CylinderGeometry(9.5 * sc, 9.5 * sc, 2, 12), basic(0xff5a1a)); lava.position.set(x, 55 * sc, z); grp.add(lava);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(G.box, basic(0xff7a1a)); f.scale.set(3 * sc, 22 * sc, 1); f.position.set(x + (i - 1.5) * 6 * sc, 40 * sc, z + 8); f.rotation.z = (i - 1.5) * 0.15; grp.add(f); }
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0x6a5a5a, fog: false })); p.scale.setScalar((7 + i * 3) * sc); p.position.set(x + i * 5, (66 + i * 10) * sc, z); grp.add(p); }
  });
  for (let i = 0; i < 14; i++) { const r = 12 + rand() * 20; const h = new THREE.Mesh(rockGeo, toon(0x4a3232)); h.scale.set(r, r * 0.5, r); h.position.set((i % 2 ? 1 : -1) * (35 + rand() * 80), 0, -110 - rand() * 120); grp.add(h); }
  return grp;
}

function mangrove(rng) {
  const g = new THREE.Group();
  const trunk = cylinder(0.3, 4, 0x5a4a32, -1.5, 3, -1.5); g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const root = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.1, 6, 12, Math.PI), toon(0x5a4a32));
    root.position.set(-1.5 + Math.cos(a) * 0.6, 0.2, -1.5 + Math.sin(a) * 0.6); root.rotation.y = a; g.add(root);
  }
  for (let i = 0; i < 6; i++) g.add(ball(1, i % 2 ? 0x3a6a3a : 0x2e5a32, -1.5 + (rng() - 0.5) * 2.4, 5 + rng() * 1.2, -1.5 + (rng() - 0.5) * 2.4));
  return { group: shadows(g), length: 3.5 };
}
function lilyWater(rng) {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.04, 24), toon(0x2f7a7a)); w.scale.z = 1.5; w.position.set(-2, 0.03, -2.5); g.add(w);
  for (let i = 0; i < 6; i++) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 12), toon(0x5fc46a)); pad.position.set(-2 + (rng() - 0.5) * 3, 0.07, -2.5 + (rng() - 0.5) * 4); g.add(pad);
    if (i % 2) g.add(ball(0.12, 0xff8fb8, pad.position.x, 0.15, pad.position.z));
  }
  for (let i = 0; i < 5; i++) { g.add(box(0.05, 1.6, 0.05, 0x6a8a3a, -0.3, 0.8, -i * 0.5)); g.add(mesh(G.cap(0.08, 0.3), toon(0x6b4a2a), -0.3, 1.6, -i * 0.5)); }
  return { group: g, length: 5 };
}
function swampPiece(rng) {
  const r = rng();
  if (r < 0.45) return mangrove(rng);
  if (r < 0.75) return lilyWater(rng);
  if (r < 0.9) return ferns(rng);
  return dinoStatue(rng);
}
function pierPosts() {
  const g = new THREE.Group();
  g.add(cylinder(0.18, 2.4, 0x5a4a32, 0, 1.2, 0));
  const lamp = new THREE.Mesh(G.sphere, glow(0xc8ff7a, 1.4)); lamp.scale.setScalar(0.22); lamp.position.y = 2.6; g.add(lamp);   // firefly lantern
  return { group: shadows(g), length: 0.5 };
}
function swampBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(61);
  for (let i = 0; i < 40; i++) {
    const x = (i % 2 ? 1 : -1) * (18 + rand() * 90), z = -60 - rand() * 180, h = 10 + rand() * 12;
    grp.add(cylinder(0.6, h, 0x3a3a2a, x, h / 2, z));
    grp.add(ball(4 + rand() * 3, 0x2e4a2e, x, h + 1, z));
  }
  return grp;
}

export function rockPillar(rng) {
  const g = new THREE.Group();
  let y = 0;
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const h = 1.2 + rng() * 1.4, r = 1.6 - i * 0.15 + rng() * 0.3;
    g.add(cylinder(r, h, i % 2 ? 0xd9774a : 0xc0603a, -2, y + h / 2, -2));
    y += h;
  }
  return { group: shadows(g, true, true), length: 4 };
}
function skeleton(rng) {
  const g = new THREE.Group();
  const bone = 0xfff6e0;
  for (let i = 0; i < 10; i++) g.add(ball(0.22, bone, -3, 2.2 + Math.sin(i / 3) * 0.5, -i * 0.6));                   // spine
  for (let i = 1; i < 7; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.9 - Math.abs(i - 3.5) * 0.12, 0.07, 6, 16, Math.PI), toon(bone)); rib.position.set(-3, 2.2, -i * 0.6); rib.rotation.set(0, Math.PI / 2, Math.PI); g.add(rib); }
  for (let i = 0; i < 5; i++) g.add(ball(0.16, bone, -3, 2.6 + i * 0.5, 0.4 + i * 0.35));                            // neck
  const skull = ball(0.5, bone, -3, 5.1, 2.3); skull.scale.set(0.4, 0.32, 0.6); g.add(skull);
  [[-0.6, -1], [0.6, -1], [-0.6, -4.5], [0.6, -4.5]].forEach(([x, z]) => g.add(cylinder(0.1, 2.2, bone, -3 + x, 1.1, z)));
  return { group: shadows(g), length: 7 };
}
function digTent(rng) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.6, 4), toon(pick(rng, [0xff8a1a, 0x3d8ef0, 0xffc21a]))); t.position.set(-2, 1.3, -2); t.rotation.y = Math.PI / 4; g.add(t);
  g.add(box(0.08, 1, 0.08, 0x5a3418, -0.4, 0.5, -0.4)).children.at(-1).rotation.z = 0.4;        // shovel handle
  g.add(box(0.3, 0.35, 0.05, 0x8892a6, -0.2, 0.1, -0.4));
  const sign = signPlane('DIG SITE', 1.8, 0.45, '#8a4f22', '#ffe7a8'); sign.rotation.y = Math.PI / 2; sign.position.set(-0.6, 1.3, -1.5); g.add(sign);
  return { group: shadows(g), length: 4 };
}
function fossilPiece(rng) {
  const r = rng();
  if (r < 0.45) return rockPillar(rng);
  if (r < 0.7) return skeleton(rng);
  return digTent(rng);
}
function ribArch() {
  const g = new THREE.Group();
  const rib = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.28, 8, 36, Math.PI), toon(0xfff6e0)); rib.position.y = 0.2; g.add(rib);
  return { group: shadows(g), length: 0.6, span: true };
}
export function canyonBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(71);
  for (let i = 0; i < 16; i++) {
    const r = 10 + rand() * 18, h = 12 + rand() * 20;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 7), toon(i % 2 ? 0xd9774a : 0xc0603a)); m.position.set((i % 2 ? 1 : -1) * (35 + rand() * 80), h / 2 - 1, -130 - rand() * 130); grp.add(m);
  }
  clouds(grp, rand, 0xffffff, 6);
  return grp;
}

// ---------------- zones ----------------
const PARK_TRAINS = [0x3dbb5c, 0xffc21a, 0xff8a1a, 0x2e8f3e, 0xe8392b];
const ZONES = [
  { id: 'gate', name: 'Welcome Gate', sky: () => skyTex('#1fa8e0', '#8ee0ff', '#e8fff0'), fog: [0xcff3e6, 60, 170], hemi: [0xc8f0ff, 0x6ab84a, 1.6], sun: 2.4,
    track: () => trackTex('#7a6a4a', ['#6a5a3c', '#8c7c58'], '#5a3418', '#7a4a24'), ground: () => groundTex(speckle('#6cc04a', ['#5ab03a', '#7fd05a', '#4a9a30', '#ffe27a'], 1200, 4)),
    trainColors: PARK_TRAINS, piece: gatePiece, pole: tikiTorch, poleGap: 15, backdrop: dinoBackdrop, portal: 0x6a8a4a, signBg: '#2e8f3e', signFg: '#fff6c8' },
  { id: 'jungle', name: 'Jungle Trail', sky: () => skyTex('#2a8a6a', '#8ed8b0', '#e0ffe8'), fog: [0xa8e0c0, 45, 150], hemi: [0xc8ffd8, 0x3a7a3a, 1.6], sun: 2.0,
    track: () => trackTex('#6a5a3c', ['#5a4a30', '#7a6a48'], '#4a2a14', '#6a3a1e'), ground: () => groundTex(speckle('#3f9e4a', ['#2e8040', '#4fb35a', '#2a7038'], 1400, 5)),
    trainColors: PARK_TRAINS, piece: junglePiece, pole: vineArch, poleGap: 22, backdrop: dinoBackdrop, portal: 0x4a6a3a, signBg: '#2e5a32', signFg: '#c8ff7a', tunnelLight: 0xc8ff7a },
  { id: 'volcano', name: 'Volcano Valley', sky: () => skyTex('#3a1020', '#a83a2a', '#ff9a5a'), fog: [0xc0603a, 45, 150], hemi: [0xffb08a, 0x5a2a2a, 1.6], sun: 1.8,
    track: () => trackTex('#3a2e2e', ['#2a2222', '#4a3a3a', '#ff6a1a'], '#2a1a14', '#4a2a1e'), ground: () => groundTex(speckle('#3a2e2e', ['#2a2222', '#4a3a3a', '#ff6a1a', '#5a4040'], 900, 4)),
    trainColors: [0x2b2b33, 0xe8392b, 0xffc21a, 0x8a3a2a], piece: volcanoPiece, pole: hotSign, poleGap: 18, backdrop: volcanoBackdrop, portal: 0x3a2a2a, signBg: '#3a1020', signFg: '#ffb03a', tunnelLight: 0xff7a1a },
  { id: 'swamp', name: 'Swamp Lagoon', sky: () => skyTex('#2a4a4a', '#6a9a8a', '#c8e0c8'), fog: [0x8aa89a, 30, 125], hemi: [0xc8f0e0, 0x3a5a3a, 1.6], sun: 1.6,
    track: () => trackTex('#4a4a32', ['#3a3a28', '#5a5a40'], '#3a2a14', '#5a3a1e'), ground: () => groundTex(speckle('#4a6a3a', ['#3a5a2a', '#5a7a4a', '#2f6a6a'], 1100, 6)),
    trainColors: [0x2f7a7a, 0x6a8a3a, 0xffc21a, 0x8a5428], piece: swampPiece, pole: pierPosts, poleGap: 14, backdrop: swampBackdrop, portal: 0x4a5a3a, signBg: '#2a4a4a', signFg: '#c8ff7a', tunnelLight: 0xc8ff7a },
  { id: 'fossil', name: 'Fossil Canyon', sky: () => skyTex('#3a8ae8', '#9ad0ff', '#ffe0b0'), fog: [0xffd8a8, 60, 170], hemi: [0xffe8c8, 0xc0703a, 1.6], sun: 2.4,
    track: () => trackTex('#9a7a5a', ['#8a6a4a', '#aa8a6a'], '#6b3f1d', '#8a5428'), ground: () => groundTex(speckle('#e8a86a', ['#d9985a', '#f0b878', '#c8884a'], 1000, 4)),
    trainColors: PARK_TRAINS, piece: fossilPiece, pole: ribArch, poleGap: 24, backdrop: canyonBackdrop, portal: 0xc0603a, signBg: '#8a4f22', signFg: '#ffe7a8' },
];

const POWERUPS = {
  magnet: { ...POWERUP_INFO.magnet, label: 'Egg Magnet' },
  boots: { ...POWERUP_INFO.boots, label: 'Dino Jump' },
  x2: { ...POWERUP_INFO.x2 },
  shield: { ...POWERUP_INFO.shield, label: 'Dino Shield' },
};

export const GreysenTheme = {
  id: 'greysen',
  title: "Greysen's Gauntlet",
  currency: 'Eggs',
  roofName: 'tram roofs',
  powerups: POWERUPS,
  characters: CHARACTERS,
  zones: ZONES,
  zoneLength: 800,          // zones come a little sooner for a 5-year-old
  tunnelLength: 30,
  missionEase: 0.6,
  difficulty: { startSpeed: 11, maxSpeed: 23, accel: 0.06, minGap: 24, movingTrainsAfter: 60, doubleTrains: 0.15, maxHurdles: 2 },
  chaserOffset: { x: 1.5, z: 2.4, caught: 1.4 },
  music: {  // bouncy jungle tune
    bpm: 132, bassWave: 'triangle', leadWave: 'triangle', leadVol: 0.1, leadEvery: 1,
    bass: [65.4, 0, 0, 65.4, 0, 0, 98, 0, 87.3, 0, 0, 87.3, 0, 0, 73.4, 0],
    lead: [523, 0, 659, 0, 784, 0, 659, 0, 880, 0, 784, 659, 587, 0, 0, 0,
           523, 0, 659, 0, 784, 0, 880, 0, 1047, 0, 880, 784, 659, 0, 0, 0,
           587, 0, 698, 0, 880, 0, 698, 0, 784, 0, 659, 587, 523, 0, 0, 0,
           440, 0, 523, 0, 587, 0, 659, 0, 587, 523, 440, 0, 523, 0, 0, 0],
  },
  buildTunnel,
  buildPlayer: (id) => buildKid(OUTFITS[id] || OUTFITS.greysen),
  buildCompanion: buildPtero,
  buildChaser: buildTrex,
  buildObstacle(kind, opts = {}) {
    switch (kind) {
      case 'barrier': return buildLog();
      case 'beam': return buildBranch();
      case 'cart': return buildCrate();
      case 'train': return buildTrain(opts.length, opts.color, opts.engine, { car: 'DINO PARK TOURS', engine: 'DINO EXPRESS', bg: '#2e8f3e', fg: '#fff6c8' });
      case 'ramp': return buildRamp(opts.length, opts.height);
    }
  },
  buildCollectible: buildEgg,
  buildPowerup,
  powerupIcon,
};
