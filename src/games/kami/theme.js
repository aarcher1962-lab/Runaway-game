// KAMI'S CURTAIN CALL – a storybook stage adventure. Each zone is a different stage set,
// from an enchanted forest to Broadway. Built on the same engine as Abel's Alley.
import { THREE, toon, outline, shadows, mesh, mulberry, C, G, box, ball, cylinder, pivot, signPlane, signTex } from '../runaway/parts.js';
import { buildKid, buildRamp, buildTrain, buildPowerup, powerupIcon, POWERUP_INFO } from '../runaway/theme.js';
import { buildTunnel, skyTex, trackTex, groundTex, speckle, clouds, pick, glow, basic, rockGeo } from '../runaway/zones.js';

const HAIR = 0xf7cf1f, HAIR2 = 0xffe08a;   // yellow, like her drawing

// ---------------- runners ----------------
const base = { hair: HAIR, hatColor: HAIR2, hat: 'long', lashes: true, scale: 0.95, eyes: 0x3d8ef0, skin: C.skin };
const OUTFITS = {
  // matches her drawing: yellow ponytail with a white bow, yellow tee with a red star, red tutu,
  // white leggings and black high-top sneakers
  kami: { ...base, hat: 'sidetail', torso: 0xf7cf1f, sleeve: 0xf7cf1f, front: 0xf7cf1f, chestStar: 0xd7262e, pants: 0xffffff, shoe: 0x1a1a1a,
    sole: 0xffffff, hightops: true, skirt: 0xd7262e, trim: 0xe8303a, shortSleeves: true, pack: 'none' },
  gown: { ...base, torso: 0x8ad0ff, sleeve: 0x8ad0ff, front: 0xc8ecff, pants: C.skin, shoe: 0xc8ecff, skirt: 0x8ad0ff, gown: true, trim: 0xffffff,
    shortSleeves: true, tiara: true, pack: 'none' },
  showstopper: { ...base, torso: 0xe8392b, sleeve: 0xe8392b, front: 0xffd23a, pants: 0x1a1a24, shoe: 0x1a1a24, hat: 'long', bow: 0xffd23a,
    star: true, pack: 'none' },
};
const CHARACTERS = [
  { id: 'kami', name: 'Kami', blurb: 'Ready for her big entrance', cost: 0, color: '#f7cf1f' },
  { id: 'gown', name: 'Princess Kami', blurb: 'Sparkling gown and tiara', cost: 1000, color: '#8ad0ff' },
  { id: 'showstopper', name: 'Showstopper Kami', blurb: 'Red-and-gold stage costume', cost: 2000, color: '#e8392b' },
];

// ---------------- the stage manager (chaser) ----------------
function buildStageManager() {
  const root = new THREE.Group();
  const hips = pivot(0, 0.95, 0); root.add(hips);
  hips.add(mesh(G.cap(0.32, 0.5), toon(0x2a2a36), 0, 0.42, 0));
  const head = pivot(0, 1.08, 0); hips.add(head);
  head.add(ball(0.3, C.skin, 0, 0.12, 0));
  const hair = ball(0.3, 0x3a2414, 0, 0.2, 0.05); hair.scale.set(0.31, 0.27, 0.3); head.add(hair);
  // headset
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.03, 6, 20, Math.PI), toon(0x111111)); band.position.y = 0.15; head.add(band);
  [-0.31, 0.31].forEach((x) => head.add(ball(0.08, 0x111111, x, 0.12, 0)));
  head.add(box(0.03, 0.03, 0.25, 0x111111, -0.3, 0.02, -0.12));
  const arms = [-1, 1].map((s) => { const sh = pivot(s * 0.42, 0.72, 0); hips.add(sh); sh.add(mesh(G.cap(0.1, 0.38), toon(0x2a2a36), 0, -0.25, 0)); sh.add(ball(0.1, C.skin, 0, -0.55, 0)); return sh; });
  const clip = new THREE.Group(); clip.add(box(0.34, 0.45, 0.03, 0x8a5a2e, 0, 0, 0)); clip.add(box(0.28, 0.36, 0.035, 0xffffff, 0, -0.02, 0)); clip.add(box(0.12, 0.05, 0.05, 0xc0c0c0, 0, 0.22, 0));
  clip.position.set(0, -0.6, -0.15); clip.rotation.x = -0.8; arms[1].add(clip);
  const legs = [-1, 1].map((s) => { const hp = pivot(s * 0.17, 0, 0); hips.add(hp); hp.add(mesh(G.cap(0.12, 0.5), toon(0x2a2a36), 0, -0.4, 0)); hp.add(box(0.2, 0.14, 0.38, 0x111111, 0, -0.82, -0.06)); return hp; });
  outline(root, 0.045); shadows(root, true, false);
  let phase = 0;
  return {
    group: root,
    animate(dt, speed) {
      phase += dt * (6 + speed * 0.3);
      const s = Math.sin(phase);
      legs[0].rotation.x = s; legs[1].rotation.x = -s;
      arms[0].rotation.x = -s * 0.8; arms[1].rotation.x = -1.2 + Math.sin(phase * 2) * 0.3;
      hips.position.y = 0.95 + Math.abs(Math.cos(phase)) * 0.08;
    },
  };
}

// ---------------- Twinkle the fairy (companion) ----------------
function buildFairy() {
  const root = new THREE.Group();
  const bob = new THREE.Group(); root.add(bob);
  const core = new THREE.Mesh(G.sphere, basic(0xfff6c8)); core.scale.setScalar(0.16); bob.add(core);
  const halo = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.35, depthWrite: false })); halo.scale.setScalar(0.32); bob.add(halo);
  [-0.05, 0.05].forEach((x) => bob.add(new THREE.Mesh(G.sphere, basic(0x5a3a7a))).children.at(-1).position.set(x, 0.03, 0.15));
  bob.children.slice(-2).forEach((e) => e.scale.setScalar(0.025));
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
  const wings = [-1, 1].map((sx) => {
    const w = pivot(sx * 0.1, 0.05, -0.05); bob.add(w);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), wingMat); m.scale.set(1, 0.6, 1); m.position.x = sx * 0.22; m.rotation.y = Math.PI / 2; w.add(m);
    return w;
  });
  const sparkles = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(G.sphere, basic(i % 2 ? 0xff8fd8 : 0xfff6c8)); s.scale.setScalar(0.04); bob.add(s); sparkles.push(s); }
  return {
    group: root,
    animate() {
      const t = performance.now() / 1000;
      bob.position.y = Math.sin(t * 3) * 0.12;
      const f = Math.sin(t * 22) * 0.7;
      wings[0].rotation.y = f; wings[1].rotation.y = -f;
      sparkles.forEach((s, i) => { const a = t * 2 + i; s.position.set(Math.cos(a) * 0.35, Math.sin(a * 1.3) * 0.2 - 0.15, Math.sin(a) * 0.35 + 0.1); });
    },
  };
}

// ---------------- obstacles ----------------
function buildVelvetRope() {   // jump over
  const g = new THREE.Group();
  [-0.95, 0.95].forEach((x) => { g.add(cylinder(0.08, 1.0, C.gold, x, 0.5, -0.2)); g.add(ball(0.13, C.gold, x, 1.05, -0.2)); g.add(cylinder(0.2, 0.06, C.gold, x, 0.03, -0.2)); });
  for (let i = 0; i <= 8; i++) { const x = -0.95 + i * (1.9 / 8); g.add(ball(0.09, 0xb0103a, x, 0.85 - Math.sin((i / 8) * Math.PI) * 0.25, -0.2)); }
  return shadows(g);
}
let bannerMats = null;
function buildBanner() {   // slide under
  const g = new THREE.Group();
  [-1.12, 1.12].forEach((x) => g.add(box(0.12, 3.2, 0.12, 0x2a2a36, x, 1.6, -0.2)));
  g.add(cylinder(0.08, 2.5, 0x2a2a36, 0, 3.05, -0.2)).children.at(-1).rotation.z = Math.PI / 2;
  bannerMats = bannerMats || [toon(0xb0103a), toon(0xb0103a), toon(0xb0103a), toon(0xb0103a), new THREE.MeshToonMaterial({ map: signTex('BREAK A LEG!', '#b0103a', '#ffd23a') }), toon(0xb0103a)];
  const b = new THREE.Mesh(G.box, bannerMats); b.scale.set(2.2, 0.85, 0.08); b.position.set(0, 1.65, -0.2); g.add(b);
  [-0.8, 0.8].forEach((x) => g.add(box(0.03, 1.0, 0.03, 0xd9c8a0, x, 2.55, -0.2)));
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), toon(C.gold)); t.rotation.x = Math.PI; t.position.set(-0.9 + i * 0.36, 1.12, -0.2); g.add(t); }
  return shadows(g);
}
let trunkMats = null;
function buildTrunk() {    // jump on top
  const g = new THREE.Group();
  trunkMats = trunkMats || [toon(0x6a3aa8), toon(0x6a3aa8), toon(0x7a4ab8), toon(0x6a3aa8), new THREE.MeshToonMaterial({ map: signTex('COSTUMES', '#6a3aa8', '#ffd23a') }), toon(0x6a3aa8)];
  const c = new THREE.Mesh(G.box, trunkMats); c.scale.set(1.8, 1.4, 2.2); c.position.set(0, 0.7, -1.1); g.add(c);
  [-0.86, 0.86].forEach((x) => [0.2, 1.2].forEach((y) => g.add(box(0.06, 0.1, 2.24, C.gold, x, y, -1.1))));
  g.add(box(0.3, 0.25, 0.06, C.gold, 0, 1.1, 0.01));
  // feather boa + a hat spilling out of the top
  for (let i = 0; i < 8; i++) g.add(ball(0.12, 0xff5ad9, -0.7 + i * 0.2, 1.48, -0.5 - Math.sin(i) * 0.3));
  g.add(cylinder(0.32, 0.05, 0x1a1a24, 0.4, 1.47, -1.5)); g.add(cylinder(0.18, 0.35, 0x1a1a24, 0.4, 1.66, -1.5));
  return shadows(g);
}

// golden musical note collectible
let noteTemplate = null;
function buildNote() {
  if (!noteTemplate) {
    noteTemplate = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xffd23a, emissive: 0x8a5a00, emissiveIntensity: 0.5, gradientMap: toon(0).gradientMap });
    const head = new THREE.Mesh(G.sphere, mat); head.scale.set(0.2, 0.15, 0.12); head.rotation.z = 0.4; head.position.set(-0.08, -0.25, 0); noteTemplate.add(head);
    const stem = new THREE.Mesh(G.box, mat); stem.scale.set(0.06, 0.6, 0.06); stem.position.set(0.09, 0.05, 0); noteTemplate.add(stem);
    const flag = new THREE.Mesh(G.box, mat); flag.scale.set(0.22, 0.08, 0.06); flag.rotation.z = -0.6; flag.position.set(0.17, 0.3, 0); noteTemplate.add(flag);
  }
  const n = noteTemplate.clone(); n.scale.setScalar(1.3); return n;
}

// ---------------- stage-set scenery (built for the LEFT side, facing +x) ----------------
const PASTEL = [0xff8fd8, 0xb08aff, 0x8ad0ff, 0xffd27a, 0x8ff0c0];
function lollipopTree(rng) {
  const g = new THREE.Group();
  const h = 2.5 + rng() * 2;
  g.add(cylinder(0.22, h, 0x9a6a4a, -1.2, h / 2, -1));
  const col = pick(rng, PASTEL);
  g.add(ball(1.3 + rng() * 0.5, col, -1.2, h + 0.9, -1));
  g.add(ball(0.8, col, -0.4, h + 0.4, -1.4));
  return { group: shadows(g), length: 3 };
}
function bigMushroom(rng) {
  const g = new THREE.Group();
  const h = 1 + rng() * 1.5;
  g.add(cylinder(0.35, h, 0xfff3d6, -1, h / 2, -1));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(pick(rng, [0xe8392b, 0xff5ad9, 0x9a6ad9]))); cap.position.set(-1, h, -1); g.add(cap);
  for (let i = 0; i < 5; i++) { const a = i * 1.3; g.add(ball(0.15, 0xffffff, -1 + Math.cos(a) * 0.7, h + 0.55, -1 + Math.sin(a) * 0.7)); }
  return { group: shadows(g), length: 2.5 };
}
function fairyLights(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(G.sphere, basic(pick(rng, [0xfff6a0, 0xff8fd8, 0x8ae8ff]))); m.scale.setScalar(0.1); m.position.set(-0.5 - rng() * 2, 0.5 + rng() * 3, -rng() * 3); g.add(m); }
  return { group: g, length: 3 };
}
function forestPiece(rng) {
  const r = rng();
  if (r < 0.45) return lollipopTree(rng);
  if (r < 0.7) return bigMushroom(rng);
  if (r < 0.85) return fairyLights(rng);
  return lollipopTree(rng);
}
function lanternPost() {
  const g = new THREE.Group();
  g.add(box(0.14, 3.4, 0.14, 0x3a2a4a, 0, 1.7, 0));
  g.add(new THREE.Mesh(G.sphere, glow(0xffe08a, 1.5))).children.at(-1).position.set(0, 3.5, 0);
  g.children.at(-1).scale.setScalar(0.28);
  return { group: shadows(g), length: 0.5 };
}
function forestBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(81);
  for (let i = 0; i < 26; i++) { const r = 8 + rand() * 10; const h = new THREE.Mesh(G.sphere, toon(pick(rand, PASTEL))); h.scale.set(r, r * 0.8, r); h.position.set((i % 2 ? 1 : -1) * (25 + rand() * 90), r * 0.3, -110 - rand() * 150); grp.add(h); }
  clouds(grp, rand, 0xfff0ff, 8);
  return grp;
}

function tower(rng) {
  const g = new THREE.Group();
  const h = 6 + rng() * 5, col = pick(rng, [0xf2e6ff, 0xffe8f2, 0xe8f4ff]);
  g.add(cylinder(1.3, h, col, -2, h / 2, -1.5));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 16), toon(pick(rng, [0x9a6ad9, 0x3d8ef0, 0xff5ad9]))); roof.position.set(-2, h + 1.5, -1.5); g.add(roof);
  g.add(box(0.1, 1.2, 0.5, 0x3a2a5a, -0.72, h * 0.6, -1.5));
  const flag = box(0.05, 0.4, 0.7, 0xffd23a, -2, h + 3.3, -1.15); g.add(flag); g.add(box(0.05, 0.9, 0.05, 0x555555, -2, h + 3.2, -1.5));
  return { group: shadows(g, true, true), length: 3.2 };
}
function ballroomPillar(rng) {
  const g = new THREE.Group();
  g.add(cylinder(0.5, 6, 0xfff6ee, -1, 3, -1));
  g.add(box(1.4, 0.4, 1.4, 0xffd23a, -1, 0.2, -1)); g.add(box(1.4, 0.4, 1.4, 0xffd23a, -1, 6.1, -1));
  const banner = box(0.06, 2.4, 1.0, pick(rng, [0x9a6ad9, 0xe8392b, 0x3d8ef0]), -0.45, 4.2, -1); g.add(banner);
  return { group: shadows(g), length: 2 };
}
function castlePiece(rng) { return rng() < 0.55 ? tower(rng) : ballroomPillar(rng); }
function garlandArch() {
  const g = new THREE.Group();
  [-4.6, 4.6].forEach((x) => { g.add(cylinder(0.3, 6.5, 0xfff6ee, x, 3.25, 0)); g.add(ball(0.4, 0xffd23a, x, 6.7, 0)); });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.12, 8, 32, Math.PI), toon(0xffd23a)); arch.position.y = 5.2; g.add(arch);
  for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; g.add(new THREE.Mesh(G.sphere, glow(i % 2 ? 0xff8fd8 : 0xfff6a0, 1))).children.at(-1).position.set(Math.cos(a) * 4.6, 5.2 + Math.sin(a) * 4.6 - 0.3, 0); g.children.at(-1).scale.setScalar(0.18); }
  return { group: shadows(g), length: 0.6, span: true };
}
function castleBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(91);
  const hill = new THREE.Mesh(G.sphere, toon(0x6ab87a)); hill.scale.set(60, 18, 40); hill.position.set(0, -4, -240); grp.add(hill);
  [[0, 34, 6], [-12, 26, 4], [12, 26, 4], [-22, 20, 3], [22, 20, 3]].forEach(([x, h, r]) => {
    grp.add(cylinder(r, h, 0xf2e6ff, x, h / 2 + 8, -230));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, r * 2.5, 16), toon(0x3d8ef0)); roof.position.set(x, h + 8 + r * 1.25, -230); grp.add(roof);
  });
  grp.add(box(40, 14, 8, 0xf2e6ff, 0, 15, -232));
  const stars = new THREE.BufferGeometry(); const pts = []; for (let i = 0; i < 300; i++) pts.push((rand() - 0.5) * 500, 60 + rand() * 120, -200 - rand() * 100);
  stars.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); grp.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, fog: false })));
  return grp;
}

function coral(rng) {
  const g = new THREE.Group();
  const col = pick(rng, [0xff6a8a, 0xff9a3a, 0xb08aff, 0xffd23a]);
  for (let i = 0; i < 5; i++) { const b = mesh(G.cap(0.18, 1 + rng() * 1.5), toon(col), -1 + (rng() - 0.5) * 1.2, 0.9, -1 + (rng() - 0.5) * 1.2); b.rotation.set((rng() - 0.5) * 0.8, 0, (rng() - 0.5) * 0.8); g.add(b); }
  return { group: shadows(g), length: 2.5 };
}
function seaweed(rng) {
  const g = new THREE.Group();
  const sway = [];
  for (let k = 0; k < 3; k++) {
    const p = pivot(-0.6 - k * 0.6, 0, -k * 0.7); g.add(p);
    for (let i = 0; i < 6; i++) p.add(ball(0.2, i % 2 ? 0x3fae4a : 0x2e8f3e, Math.sin(i) * 0.15, 0.3 + i * 0.5, 0));
    sway.push([p, 'z', 0]);
  }
  g.userData.sway = sway.map((s) => s[0]);
  return { group: g, length: 2.4 };
}
function shell(rng) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI), toon(0xffc8d8)); s.scale.set(0.9, 0.7, 0.9); s.rotation.x = -Math.PI / 2; s.position.set(-1, 0.05, -1); g.add(s);
  g.add(ball(0.25, 0xffffff, -1, 0.3, -1.2));   // a pearl
  for (let i = 0; i < 6; i++) g.add(new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xc8ffff, transparent: true, opacity: 0.5 }))).children.at(-1).position.set(-0.6 - rng(), 1 + rng() * 4, -rng() * 2);
  g.children.slice(-6).forEach((b) => b.scale.setScalar(0.12 + Math.random() * 0.12));
  return { group: g, length: 2.5 };
}
function underwaterPiece(rng) {
  const r = rng();
  if (r < 0.4) return coral(rng);
  if (r < 0.75) return seaweed(rng);
  return shell(rng);
}
function kelpPost() {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) g.add(ball(0.16, i % 2 ? 0x3fae4a : 0x6bcf5a, Math.sin(i) * 0.1, 0.3 + i * 0.45, 0));
  return { group: g, length: 0.4 };
}
function underwaterBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(101);
  for (let i = 0; i < 20; i++) { const r = 10 + rand() * 18; const h = new THREE.Mesh(rockGeo, toon(0x2a6a8a)); h.scale.set(r, r * 0.7, r); h.position.set((i % 2 ? 1 : -1) * (30 + rand() * 80), 0, -110 - rand() * 150); grp.add(h); }
  // light rays from the surface
  for (let i = 0; i < 8; i++) { const ray = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0xc8ffff, transparent: true, opacity: 0.12, fog: false, depthWrite: false })); ray.scale.set(4, 140, 1); ray.position.set((rand() - 0.5) * 160, 50, -150 - rand() * 60); ray.rotation.z = 0.3; grp.add(ray); }
  return grp;
}

export function snowPine(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.6 - i * 0.4, 1.8, 10), toon(0x2e6a5a)); c.position.set(-1.5, 1.5 + i * 1.1, -1.5); g.add(c); const s = new THREE.Mesh(new THREE.ConeGeometry(1.2 - i * 0.35, 0.6, 10), toon(0xffffff)); s.position.set(-1.5, 2.2 + i * 1.1, -1.5); g.add(s); }
  g.add(cylinder(0.2, 0.8, 0x6a4a3a, -1.5, 0.4, -1.5));
  return { group: shadows(g), length: 3 };
}
export function iceCrystals(rng) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const h = 1 + rng() * 2.5; const m = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow(0x8ae8ff, 0.6)); m.scale.set(0.4, h, 0.4); m.position.set(-0.8 - rng() * 1.5, h * 0.55, -rng() * 2); m.rotation.z = (rng() - 0.5) * 0.6; g.add(m); }
  return { group: g, length: 2.5 };
}
function snowman(rng) {
  const g = new THREE.Group();
  g.add(ball(0.7, 0xffffff, -1.2, 0.6, -1)); g.add(ball(0.5, 0xffffff, -1.2, 1.5, -1)); g.add(ball(0.35, 0xffffff, -1.2, 2.2, -1));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 8), toon(0xff8a1a)); nose.rotation.z = -Math.PI / 2; nose.position.set(-0.75, 2.2, -1); g.add(nose);
  [-0.12, 0.12].forEach((z) => g.add(ball(0.05, 0x111111, -0.88, 2.32, -1 + z)));
  g.add(mesh(new THREE.TorusGeometry(0.33, 0.08, 6, 16), toon(0xe8392b), -1.2, 1.9, -1)).children.at(-1).rotation.x = Math.PI / 2;
  return { group: shadows(g), length: 2 };
}
function snowPiece(rng) {
  const r = rng();
  if (r < 0.45) return snowPine(rng);
  if (r < 0.8) return iceCrystals(rng);
  return snowman(rng);
}
function iciclePost() {
  const g = new THREE.Group();
  g.add(box(0.14, 3.2, 0.14, 0xc8e8ff, 0, 1.6, 0));
  const l = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glow(0x8ae8ff, 1.2)); l.position.y = 3.5; g.add(l);
  return { group: g, length: 0.5 };
}
export function snowBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(111);
  for (let i = 0; i < 12; i++) { const r = 14 + rand() * 20, h = 25 + rand() * 30; const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), toon(0xe8f4ff)); m.position.set((i % 2 ? 1 : -1) * (40 + rand() * 80), h / 2 - 2, -150 - rand() * 120); grp.add(m); }
  [[0, 40], [-14, 28], [14, 28]].forEach(([x, h]) => { const s = new THREE.Mesh(new THREE.ConeGeometry(4, h, 6), glow(0x8ae8ff, 0.5)); s.position.set(x, h / 2, -240); grp.add(s); });
  clouds(grp, rand, 0xffffff, 6);
  return grp;
}

function theater(rng, name) {
  const g = new THREE.Group();
  const w = 7 + rng() * 2, h = 8 + rng() * 3;
  g.add(box(5, h, w, pick(rng, [0x4a2a5a, 0x2a2a4a, 0x5a2a3a]), -2.5, h / 2, -w / 2));
  // marquee with chaser bulbs
  g.add(box(1.4, 1.6, w - 0.6, 0x1a1a24, 0.6, 4.2, -w / 2));
  const s = signPlane(name, w - 1.4, 1.1, '#1a1a24', '#ffd23a'); s.rotation.y = Math.PI / 2; s.position.set(1.32, 4.2, -w / 2); g.add(s);
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(G.sphere, basic(i % 2 ? 0xfff6a0 : 0xffffff)); b.scale.setScalar(0.08); b.position.set(1.32, 3.35, -0.4 - i * (w - 0.8) / 12); g.add(b); }
  g.add(box(0.1, 2.6, 2.2, 0xb0103a, 0.05, 1.3, -w / 2));   // red doors
  // vertical blade sign
  g.add(box(0.3, 4, 1, 0xe8392b, 0.2, h - 2.5, -0.8));
  return { group: shadows(g, true, true), length: w };
}
const SHOWS = ['KAMI TONIGHT!', 'SOLD OUT', 'THE MUSICAL', 'OPENING NIGHT', 'STARRING KAMI', 'ENCORE!'];
function spotlightPiece(rng) {
  const g = new THREE.Group();
  g.add(cylinder(0.4, 0.8, 0x2a2a36, -1, 0.4, -1));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.5, 18, 16, 1, true), new THREE.MeshBasicMaterial({ color: pick(rng, [0xfff6a0, 0xff8fd8, 0x8ae8ff]), transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(-1, 9.5, -1); beam.rotation.z = Math.PI + (rng() - 0.5) * 0.6; g.add(beam);
  g.userData.spinners = [[beam, 'z', (rng() - 0.5) * 0.4]];
  return { group: g, length: 2 };
}
function broadwayPiece(rng) {
  if (rng() < 0.75) return theater(rng, pick(rng, SHOWS));
  return spotlightPiece(rng);
}
function starLamp() {
  const g = new THREE.Group();
  g.add(box(0.12, 3.4, 0.12, 0x1a1a24, 0, 1.7, 0));
  const star = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 5), basic(0xffd23a)); star.rotation.x = Math.PI / 2; star.position.y = 3.6; g.add(star);
  return { group: g, length: 0.5 };
}
function broadwayBackdrop() {
  const grp = new THREE.Group();
  const rand = mulberry(121);
  const neon = [0xff3df2, 0xffd23a, 0x3df2ff, 0xff8fd8];
  for (let i = 0; i < 36; i++) {
    const w = 6 + rand() * 10, h = 18 + rand() * 40;
    const b = box(w, h, 6, 0x231a3a, (i % 2 ? 1 : -1) * (25 + rand() * 100), h / 2, -140 - rand() * 120); grp.add(b);
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: pick(rand, neon), fog: false })); s.scale.set(w * 0.7, 1.2, 6.2); s.position.set(b.position.x, h * (0.3 + k * 0.25), b.position.z); grp.add(s); }
  }
  const stars = new THREE.BufferGeometry(); const pts = []; for (let i = 0; i < 300; i++) pts.push((rand() - 0.5) * 500, 60 + rand() * 120, -200 - rand() * 100);
  stars.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); grp.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, fog: false })));
  return grp;
}

// ---------------- zones ----------------
const ZONES = [
  { id: 'forest', name: 'Enchanted Forest', sky: () => skyTex('#8a6ad9', '#f0a8e0', '#fff0d8'), fog: [0xf0c8e8, 55, 165], hemi: [0xffe0ff, 0x8ad08a, 1.7], sun: 2.2,
    track: () => trackTex('#a88a6a', ['#987a5a', '#b89a7a'], '#8a5a8a', '#aa7aaa'), ground: () => groundTex(speckle('#8ad08a', ['#7ac07a', '#9ae09a', '#ff8fd8', '#fff6a0'], 1200, 4)),
    trainColors: [0xff8fd8, 0xb08aff, 0x8ad0ff, 0xffd27a], piece: forestPiece, pole: lanternPost, poleGap: 16, backdrop: forestBackdrop, portal: 0x8a5a8a, signBg: '#6a3aa8', signFg: '#ffe08a', tunnelLight: 0xff8fd8 },
  { id: 'castle', name: 'Castle Ballroom', sky: () => skyTex('#1a1a5a', '#5a4ab0', '#ffb0d0'), fog: [0x8a7ac8, 55, 165], hemi: [0xe0d8ff, 0x7a6aa8, 1.6], sun: 1.8,
    track: () => trackTex('#d8c8e8', ['#c8b8d8', '#e8d8f8'], '#9a6ad9', '#b08aff'), ground: () => groundTex((c, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#f2e6ff' : '#c8b0e8'; c.fillRect(x * 32, y * 32, 32, 32); } }),
    trainColors: [0xffffff, 0x3d8ef0, 0xffd23a, 0x9a6ad9], piece: castlePiece, pole: garlandArch, poleGap: 22, backdrop: castleBackdrop, portal: 0xf2e6ff, signBg: '#3d2a8a', signFg: '#ffd23a', tunnelLight: 0xffd23a },
  { id: 'sea', name: 'Underwater Kingdom', sky: () => skyTex('#0a3a6a', '#1a7ab0', '#7ae0e0'), fog: [0x2a8aa8, 35, 130], hemi: [0xa8ffff, 0x2a6a8a, 1.7], sun: 1.6,
    track: () => trackTex('#d8c08a', ['#c8b07a', '#e8d09a'], '#8a6a4a', '#aa8a5a'), ground: () => groundTex(speckle('#f0d8a0', ['#e0c890', '#ffe8b0', '#ff9ab0', '#ffffff'], 900, 4)),
    trainColors: [0x2bb3c0, 0xff6a8a, 0xffd23a, 0xb08aff], piece: underwaterPiece, pole: kelpPost, poleGap: 12, backdrop: underwaterBackdrop, portal: 0x2a6a8a, signBg: '#0a3a6a', signFg: '#8affff', tunnelLight: 0x8affff },
  { id: 'snow', name: 'Snowy Palace', sky: () => skyTex('#6aa8e8', '#c8e4ff', '#ffffff'), fog: [0xe0f0ff, 50, 160], hemi: [0xffffff, 0xa8c8e8, 1.7], sun: 2.2,
    track: () => trackTex('#c8d8e8', ['#b8c8d8', '#e8f0ff'], '#8a9ab0', '#aabace'), ground: () => groundTex(speckle('#f4f8ff', ['#e0ecf8', '#ffffff', '#c8dcf0'], 900, 5)),
    trainColors: [0x3d8ef0, 0xe8392b, 0xffffff, 0x8ae8ff], piece: snowPiece, pole: iciclePost, poleGap: 15, backdrop: snowBackdrop, portal: 0xc8e8ff, signBg: '#3d6aa8', signFg: '#ffffff', tunnelLight: 0x8ae8ff },
  { id: 'broadway', name: 'Broadway Lights', sky: () => skyTex('#0a0420', '#2a0f4a', '#b03d6a'), fog: [0x2a0f3a, 45, 150], hemi: [0xffd8ff, 0x4a2a5a, 1.5], sun: 1.3,
    track: () => trackTex('#2a2a36', ['#3a3a46', '#22222e'], '#ffd23a', '#fff6a0'), ground: () => groundTex((c, w, h) => { c.fillStyle = '#3a2a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; for (let i = 0; i < 4; i++) { const x = 32 + (i % 2) * 128, y = 32 + Math.floor(i / 2) * 128; c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 9 : 22; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } }),
    trainColors: [0xb0103a, 0xffd23a, 0x1a1a24, 0xff5ad9], piece: broadwayPiece, pole: starLamp, poleGap: 14, backdrop: broadwayBackdrop, portal: 0xb0103a, signBg: '#1a1a24', signFg: '#ffd23a', tunnelLight: 0xffd23a },
];

const POWERUPS = {
  magnet: { ...POWERUP_INFO.magnet, label: 'Note Magnet' },
  boots: { ...POWERUP_INFO.boots, label: 'Grand Jeté Jump' },
  x2: { ...POWERUP_INFO.x2, label: 'Double Applause' },
  shield: { ...POWERUP_INFO.shield, label: 'Fairy Shield' },
};

export const KamiTheme = {
  id: 'kami',
  title: "Kami's Curtain Call",
  currency: 'Notes',
  roofName: 'carriage roofs',
  powerups: POWERUPS,
  characters: CHARACTERS,
  zones: ZONES,
  zoneLength: 1000,
  tunnelLength: 30,
  chaserOffset: { x: 1.1, z: 3.4, caught: 2.0 },
  music: {  // a sweet, sweeping storybook melody (original)
    bpm: 116, bassWave: 'triangle', leadWave: 'sine', leadVol: 0.12, leadLen: 2.2, leadEvery: 1,
    bass: [87.3, 0, 0, 0, 130.8, 0, 0, 0, 98, 0, 0, 0, 130.8, 0, 0, 0, 110, 0, 0, 0, 130.8, 0, 0, 0, 116.5, 0, 0, 0, 130.8, 0, 0, 0],
    lead: [523, 0, 0, 659, 0, 0, 784, 0, 880, 0, 0, 0, 784, 0, 0, 0,
           698, 0, 0, 659, 0, 0, 587, 0, 659, 0, 0, 0, 0, 0, 0, 0,
           587, 0, 0, 698, 0, 0, 880, 0, 1047, 0, 0, 0, 988, 0, 880, 0,
           784, 0, 0, 0, 880, 0, 784, 0, 698, 0, 0, 0, 0, 0, 0, 0],
  },
  buildTunnel,
  buildPlayer: (id) => buildKid(OUTFITS[id] || OUTFITS.kami),
  buildCompanion: buildFairy,
  buildChaser: buildStageManager,
  buildObstacle(kind, opts = {}) {
    switch (kind) {
      case 'barrier': return buildVelvetRope();
      case 'beam': return buildBanner();
      case 'cart': return buildTrunk();
      case 'train': return buildTrain(opts.length, opts.color, opts.engine, { car: 'STORYBOOK LINE', engine: 'ROYAL EXPRESS', bg: '#3d2a8a', fg: '#ffd23a' });
      case 'ramp': return buildRamp(opts.length, opts.height);
    }
  },
  buildCollectible: buildNote,
  buildPowerup,
  powerupIcon,
};
