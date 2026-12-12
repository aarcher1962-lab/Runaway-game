// RUNAWAY! – The Great Escape
// Theme pack: characters, obstacles, collectibles and the Old West mining-town world.
// Everything visual is built from simple shapes so it stays light on phones.
import * as THREE from 'three';
import { toon, outline, shadows, canvasTexture, mesh, mulberry } from '../../engine/toon.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
const C = {
  skin: 0xffc796, jacket: 0xe8392b, shirt: 0xffffff, jeans: 0x2f6fd6, shoe: 0xff4a3d, sole: 0xffffff,
  cap: 0xe8392b, hair: 0x6b3a1e, pack: 0xffc21a, gold: 0xffc21a, wood: 0xb5763a, woodDark: 0x7a4a24,
  steel: 0xbcc6d4, rail: 0x9aa3ad,
};

// ---------- geometry shared by many objects ----------
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 20, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14),
};
function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = mesh(G.box, toon(color), x, y, z); m.scale.set(w, h, d); return m;
}
function ball(r, color, x = 0, y = 0, z = 0) {
  const m = mesh(G.sphere, toon(color), x, y, z); m.scale.setScalar(r); return m;
}
function cylinder(r, h, color, x = 0, y = 0, z = 0) {
  const m = mesh(G.cyl, toon(color), x, y, z); m.scale.set(r, h, r); return m;
}
function pivot(x, y, z, ...kids) { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach((k) => g.add(k)); return g; }

// ---------- gear shape (used for collectibles and decorations) ----------
function gearShape(rOut = 0.42, rIn = 0.33, teeth = 10, hole = 0.13) {
  const s = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = (i % 4 === 1 || i % 4 === 2) ? rOut : rIn;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
  }
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
  return s;
}
const gearGeo = new THREE.ExtrudeGeometry(gearShape(), { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
gearGeo.center();
const gearMat = new THREE.MeshToonMaterial({ color: C.gold, emissive: 0x7a4a00, emissiveIntensity: 0.5, gradientMap: toon(0).gradientMap });

// ---------- sign textures ----------
const signCache = new Map();
function signTex(text, bg = '#7a3e1c', fg = '#ffe7a8', w = 512, h = 128) {
  const k = text + bg + fg;
  if (!signCache.has(k)) {
    signCache.set(k, canvasTexture(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
      g.font = `${h * 0.58}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.5)'; g.strokeText(text, w / 2, h / 2 + 4);
      g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 4);
    }));
  }
  return signCache.get(k);
}
function signPlane(text, w, h, bg, fg) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg) }));
  return m;
}

// =====================================================================
// CHARACTERS
// =====================================================================
function buildMax() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);          // everything that leans
  const hips = pivot(0, 0.86, 0); body.add(hips);

  // torso + jacket
  const torso = mesh(G.cap(0.27, 0.32), toon(C.jacket), 0, 0.36, 0); hips.add(torso);
  hips.add(box(0.3, 0.42, 0.05, C.shirt, 0, 0.36, -0.25));  // shirt front
  // backpack with a gear emblem (we mostly see Max from behind)
  const pack = box(0.46, 0.5, 0.2, C.pack, 0, 0.42, 0.3); hips.add(pack);
  const emblem = new THREE.Mesh(gearGeo, toon(0xff7a1a)); emblem.scale.setScalar(0.42); emblem.position.set(0, 0.44, 0.42); hips.add(emblem);
  hips.add(box(0.5, 0.12, 0.22, 0xd99a12, 0, 0.18, 0.3));

  // head
  const head = pivot(0, 0.86, 0); hips.add(head);
  head.add(ball(0.34, C.skin, 0, 0.2, 0));
  head.add(ball(0.07, C.skin, -0.34, 0.18, 0)); head.add(ball(0.07, C.skin, 0.34, 0.18, 0)); // ears
  const hairBack = ball(0.33, C.hair, 0, 0.2, 0.06); hairBack.scale.set(0.34, 0.3, 0.32); head.add(hairBack);
  // backwards cap: dome + brim pointing back toward the camera
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(C.cap));
  dome.position.y = 0.27; head.add(dome);
  const brim = box(0.42, 0.05, 0.3, C.cap, 0, 0.28, 0.42); head.add(brim);
  head.add(box(0.36, 0.04, 0.02, 0xffffff, 0, 0.36, 0.33));
  // face (seen on the menu screen)
  [-0.12, 0.12].forEach((x) => {
    const w = ball(0.085, 0xffffff, x, 0.27, -0.28); w.scale.set(0.075, 0.095, 0.06); head.add(w);
    head.add(ball(0.048, 0x22140c, x * 1.05, 0.26, -0.33));
    head.add(ball(0.016, 0xffffff, x * 1.05 + 0.015, 0.28, -0.37));
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI), toon(0x7a2a1a));
  smile.rotation.z = Math.PI; smile.position.set(0, 0.1, -0.3); smile.userData.noOutline = true; head.add(smile);
  head.add(ball(0.04, 0xffa070, 0, 0.17, -0.34)); // nose

  // arms
  const arms = [-1, 1].map((s) => {
    const sh = pivot(s * 0.38, 0.56, 0); hips.add(sh);
    const upper = mesh(G.cap(0.1, 0.32), toon(C.jacket), 0, -0.22, 0); sh.add(upper);
    sh.add(ball(0.1, C.skin, 0, -0.5, 0));
    return sh;
  });
  // legs
  const legs = [-1, 1].map((s) => {
    const hp = pivot(s * 0.15, 0, 0); hips.add(hp);
    hp.add(mesh(G.cap(0.12, 0.42), toon(C.jeans), 0, -0.36, 0));
    hp.add(box(0.2, 0.14, 0.36, C.shoe, 0, -0.73, -0.06));
    hp.add(box(0.21, 0.05, 0.37, C.sole, 0, -0.8, -0.06));
    return hp;
  });
  outline(root, 0.045);
  shadows(root, true, false);

  let phase = 0;
  function animate(state, dt, speed) {
    const t = performance.now() / 1000;
    body.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
    hips.position.y = 0.86; head.rotation.set(0, 0, 0);
    if (state === 'run') {
      phase += dt * (6 + speed * 0.32);
      const s = Math.sin(phase);
      legs[0].rotation.x = s * 1.0; legs[1].rotation.x = -s * 1.0;
      arms[0].rotation.x = -s * 0.9; arms[1].rotation.x = s * 0.9;
      arms[0].rotation.z = -0.15; arms[1].rotation.z = 0.15;
      hips.position.y = 0.86 + Math.abs(Math.cos(phase)) * 0.09;
      body.rotation.x = -0.12;
    } else if (state === 'jump') {
      legs[0].rotation.x = -1.1; legs[1].rotation.x = 0.5;
      arms[0].rotation.x = -2.6; arms[1].rotation.x = -2.2;
      arms[0].rotation.z = -0.3; arms[1].rotation.z = 0.3;
      body.rotation.x = -0.25;
    } else if (state === 'slide') {
      body.rotation.x = 1.15; body.position.y = 0.05;
      legs[0].rotation.x = -1.4; legs[1].rotation.x = -1.2;
      arms[0].rotation.x = 1.6; arms[1].rotation.x = 1.4;
      head.rotation.x = -0.9;
    } else if (state === 'fall') {
      body.rotation.x = 1.5; body.position.y = 0.2;
      legs[0].rotation.x = -0.4; legs[1].rotation.x = 0.4;
      arms[0].rotation.x = -2.8; arms[1].rotation.x = -2.8;
    } else if (state === 'stumble') {
      phase += dt * 12;
      body.rotation.z = Math.sin(phase * 2) * 0.25;
      legs[0].rotation.x = Math.sin(phase) * 0.9; legs[1].rotation.x = -Math.sin(phase) * 0.9;
      arms[0].rotation.x = -2; arms[1].rotation.x = -1.5;
    } else { // idle on the menu
      const b = Math.sin(t * 2.2);
      legs[0].rotation.x = 0; legs[1].rotation.x = 0;
      arms[0].rotation.x = 0.1 + b * 0.05; arms[1].rotation.x = -0.1 - b * 0.05;
      arms[0].rotation.z = -0.2; arms[1].rotation.z = 0.2;
      hips.position.y = 0.86 + b * 0.02;
      head.rotation.y = Math.sin(t * 0.7) * 0.25;
    }
  }
  return { group: root, animate, shoes: legs };
}

function buildBolt() {
  const root = new THREE.Group();
  const bob = new THREE.Group(); root.add(bob);
  const body = ball(0.3, 0xf4f7fb, 0, 0, 0); body.scale.set(0.34, 0.3, 0.3); bob.add(body);
  const visor = ball(0.24, 0x1d2a44, 0, 0.03, 0.12); visor.scale.set(0.25, 0.17, 0.2); bob.add(visor);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x4ff3ff });
  [-0.08, 0.08].forEach((x) => { const e = new THREE.Mesh(G.sphere, eyeMat); e.scale.set(0.045, 0.06, 0.03); e.position.set(x, 0.04, 0.31); e.userData.noOutline = true; bob.add(e); });
  bob.add(cylinder(0.015, 0.2, 0x8892a6, 0, 0.36, 0));
  const tip = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xff5a4a })); tip.scale.setScalar(0.05); tip.position.y = 0.48; tip.userData.noOutline = true; bob.add(tip);
  [-1, 1].forEach((s) => { const arm = ball(0.07, 0xf4f7fb, s * 0.36, -0.05, 0); bob.add(arm); });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 10), new THREE.MeshBasicMaterial({ color: 0xffa21a }));
  flame.rotation.x = Math.PI; flame.position.y = -0.38; flame.userData.noOutline = true; bob.add(flame);
  outline(root, 0.03); shadows(root, true, false);
  return {
    group: root,
    animate(dt) {
      const t = performance.now() / 1000;
      bob.position.y = Math.sin(t * 4) * 0.08;
      bob.rotation.z = Math.sin(t * 2.3) * 0.15;
      flame.scale.y = 0.8 + Math.random() * 0.5;
    },
  };
}

// Professor Pickle – the chaser. Lab coat, pickle-green vest, wild white hair.
function buildPickle() {
  const root = new THREE.Group();
  const hips = pivot(0, 0.95, 0); root.add(hips);
  hips.add(mesh(G.cap(0.33, 0.5), toon(0xffffff), 0, 0.42, 0));
  hips.add(box(0.36, 0.5, 0.05, 0x5fae2e, 0, 0.48, -0.31));
  const coatTail = box(0.66, 0.5, 0.3, 0xf2f2f2, 0, -0.02, 0.05); hips.add(coatTail);
  const head = pivot(0, 1.08, 0); hips.add(head);
  head.add(ball(0.3, C.skin, 0, 0.12, 0));
  head.add(ball(0.08, 0xffa070, 0, 0.08, -0.3));
  [[-0.28, 0.2, 0.05], [0.28, 0.2, 0.05], [0, 0.32, 0.18], [-0.2, 0.3, 0.2], [0.2, 0.3, 0.2], [0, 0.18, 0.28]]
    .forEach(([x, y, z]) => head.add(ball(0.15, 0xf8f8f8, x, y, z)));
  const goggles = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24), toon(0x7a4a24));
  goggles.rotation.x = Math.PI / 2; goggles.position.y = 0.28; head.add(goggles);
  [-0.12, 0.12].forEach((x) => head.add(ball(0.08, 0x58d6ff, x, 0.32, -0.26)));
  const arms = [-1, 1].map((s) => { const sh = pivot(s * 0.42, 0.72, 0); hips.add(sh); sh.add(mesh(G.cap(0.1, 0.38), toon(0xffffff), 0, -0.25, 0)); sh.add(ball(0.1, C.skin, 0, -0.55, 0)); return sh; });
  // he's waving a big wrench
  const wrench = new THREE.Group(); wrench.add(box(0.07, 0.6, 0.07, C.steel, 0, 0.25, 0)); wrench.add(box(0.22, 0.12, 0.08, C.steel, 0, 0.58, 0));
  wrench.position.y = -0.55; arms[1].add(wrench);
  const legs = [-1, 1].map((s) => { const hp = pivot(s * 0.17, 0, 0); hips.add(hp); hp.add(mesh(G.cap(0.12, 0.5), toon(0x5b4636), 0, -0.4, 0)); hp.add(box(0.2, 0.14, 0.38, 0x3a2a1e, 0, -0.82, -0.06)); return hp; });
  outline(root, 0.045); shadows(root, true, false);
  let phase = 0;
  return {
    group: root,
    animate(dt, speed) {
      phase += dt * (6 + speed * 0.3);
      const s = Math.sin(phase);
      legs[0].rotation.x = s; legs[1].rotation.x = -s;
      arms[0].rotation.x = -s * 0.8; arms[1].rotation.x = -2.4 + Math.sin(phase * 2) * 0.4;
      hips.position.y = 0.95 + Math.abs(Math.cos(phase)) * 0.08;
      head.rotation.z = Math.sin(phase * 0.5) * 0.12;
    },
  };
}

// =====================================================================
// OBSTACLES
// Each returns a Group with its origin at the lane centre, ground level,
// FRONT edge (closest to the player) at z = 0, extending toward -z.
// =====================================================================
const TRAIN_COLORS = [0xe8392b, 0x1f9ed6, 0xffb81c, 0x3dbb5c, 0x8c4fd6, 0xff7a1a];

function buildBarrier() {
  const g = new THREE.Group();
  [-0.95, 0.95].forEach((x) => g.add(box(0.16, 1.0, 0.16, C.woodDark, x, 0.5, -0.2)));
  const plankTex = canvasTexture(256, 64, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e8392b'; c.beginPath(); c.moveTo(i * 40 - 20, h); c.lineTo(i * 40 + 12, 0); c.lineTo(i * 40 + 44, 0); c.lineTo(i * 40 + 12, h); c.fill(); }
  });
  const plank = new THREE.Mesh(G.box, [toon(0xffffff), toon(0xffffff), toon(0xffffff), toon(0xffffff), new THREE.MeshToonMaterial({ map: plankTex }), new THREE.MeshToonMaterial({ map: plankTex })]);
  plank.scale.set(2.1, 0.42, 0.12); plank.position.set(0, 0.72, -0.2); g.add(plank);
  g.add(box(2.0, 0.12, 0.1, C.wood, 0, 0.3, -0.2));
  return shadows(g);
}

function buildBeam() {
  const g = new THREE.Group();
  [-1.12, 1.12].forEach((x) => g.add(box(0.2, 3.0, 0.2, C.woodDark, x, 1.5, -0.2)));
  g.add(box(2.5, 0.22, 0.26, C.wood, 0, 2.92, -0.2));
  const sign = new THREE.Mesh(G.box, [toon(0x222222), toon(0x222222), toon(0x222222), toon(0x222222),
    new THREE.MeshToonMaterial({ map: signTex('LOW BRIDGE', '#ffcc1a', '#2a1a0a') }), toon(0x7a4a24)]);
  sign.scale.set(2.2, 0.8, 0.14); sign.position.set(0, 1.62, -0.2); g.add(sign);
  // chains
  [-0.8, 0.8].forEach((x) => g.add(box(0.04, 0.84, 0.04, 0x555555, x, 2.42, -0.2)));
  return shadows(g);
}

function buildCart() {
  const g = new THREE.Group();
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.8, 1.0, 4, 1), toon(0xc0562a));
  tub.rotation.y = Math.PI / 4; tub.scale.set(1.0, 1, 1.5); tub.position.set(0, 0.85, -1.1); g.add(tub);
  g.add(box(1.5, 0.12, 2.25, 0x6b3a1e, 0, 1.33, -1.1));
  for (let i = 0; i < 7; i++) g.add(ball(0.25 + Math.random() * 0.1, i % 3 ? 0xffc21a : 0x9b9b9b, (Math.random() - 0.5) * 0.9, 1.4, -1.1 + (Math.random() - 0.5) * 1.4));
  [[-0.7, -0.4], [0.7, -0.4], [-0.7, -1.8], [0.7, -1.8]].forEach(([x, z]) => {
    const w = cylinder(0.28, 0.12, 0x333a44, x, 0.3, z); w.rotation.z = Math.PI / 2; g.add(w);
  });
  return shadows(g);
}

function buildTrain(length, color, isEngine) {
  const g = new THREE.Group();
  const H = 3.0;
  // body
  g.add(box(2.3, 2.3, length - 0.3, color, 0, 1.55, -length / 2));
  g.add(box(2.5, 0.25, length, 0x3a2a22, 0, 2.82, -length / 2));                 // roof
  g.add(box(2.36, 0.25, length - 0.2, 0xffffff, 0, 2.2, -length / 2));           // stripe
  g.add(box(2.4, 0.35, length - 0.1, 0x2b2b33, 0, 0.42, -length / 2));           // chassis
  // windows / panels both sides
  const nWin = Math.max(2, Math.floor(length / 3));
  for (let i = 0; i < nWin; i++) {
    const z = -((i + 0.5) / nWin) * length;
    g.add(box(2.34, 0.8, 1.2, 0x2c3a5a, 0, 1.55, z));
  }
  // wheels
  for (let z = -1.2; z > -length + 0.6; z -= 2.6) {
    [-1.0, 1.0].forEach((x) => { const w = cylinder(0.45, 0.16, 0x22262c, x, 0.45, z); w.rotation.z = Math.PI / 2; g.add(w); });
  }
  if (isEngine) {
    // steam locomotive front: boiler, smokestack, cow-catcher, headlight
    const boiler = cylinder(0.95, 3.2, 0x2b2b33, 0, 1.65, 1.6); boiler.rotation.x = Math.PI / 2; g.add(boiler);
    const ring = cylinder(0.98, 0.2, C.gold, 0, 1.65, 3.2); ring.rotation.x = Math.PI / 2; g.add(ring);
    g.add(cylinder(0.3, 1.1, 0x2b2b33, 0, 2.9, 2.2));
    g.add(cylinder(0.45, 0.25, 0x2b2b33, 0, 3.5, 2.2));
    const lamp = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); lamp.scale.setScalar(0.3); lamp.position.set(0, 2.55, 3.25); g.add(lamp);
    const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.0, 4, 1), toon(0xe8392b));
    catcher.rotation.set(-Math.PI / 2, Math.PI / 4, 0); catcher.scale.set(1, 1, 0.5); catcher.position.set(0, 0.5, 3.4); g.add(catcher);
    g.userData.frontExtra = 3.9; // engine sticks out in front of the car body
  }
  const label = signPlane(isEngine ? 'RUNAWAY EXPRESS' : 'GEARTOWN LINE', Math.min(5, length * 0.5), 0.5, '#2b2b33', '#ffd23a');
  label.rotation.y = Math.PI / 2; label.position.set(1.19, 2.2, -length / 2); g.add(label);
  const label2 = label.clone(); label2.rotation.y = -Math.PI / 2; label2.position.x = -1.19; g.add(label2);
  return shadows(g);
}

function buildRamp(length, height) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(length, 0); s.lineTo(length, height); s.lineTo(0, 0.05);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: false });
  const m = new THREE.Mesh(geo, toon(C.wood));
  // shape x → world -z, extrude z → world x
  m.rotation.y = Math.PI / 2; m.position.set(-1.1, 0, 0);
  const g = new THREE.Group(); g.add(m);
  // slats
  for (let i = 0.5; i < length; i += 0.8) {
    const y = (i / length) * height;
    g.add(box(2.3, 0.08, 0.16, C.woodDark, 0, y + 0.06, -i));
  }
  return shadows(g);
}

// =====================================================================
// COLLECTIBLES + POWER-UPS
// =====================================================================
function buildGear() { const m = new THREE.Mesh(gearGeo, gearMat); m.scale.setScalar(1.15); return m; }

const POWERUP_INFO = {
  magnet: { label: 'Gear Magnet', color: '#e8392b', dur: 10 },
  boots: { label: 'Spring Boots', color: '#3dbb5c', dur: 10 },
  x2: { label: 'Double Score', color: '#ffb81c', dur: 12 },
  shield: { label: 'Bolt Shield', color: '#1f9ed6', dur: 30 },
};
export function powerupIcon(type, size = 128) {
  return canvasTexture(size, size, (c, w) => {
    const s = w / 128;
    c.save(); c.scale(s, s);
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (type === 'magnet') {
      c.lineWidth = 26; c.strokeStyle = '#e8392b';
      c.beginPath(); c.arc(64, 58, 32, Math.PI, 0); c.lineTo(96, 96); c.moveTo(32, 58); c.lineTo(32, 96); c.stroke();
      c.strokeStyle = '#e8e8ee'; c.beginPath(); c.moveTo(32, 88); c.lineTo(32, 104); c.moveTo(96, 88); c.lineTo(96, 104); c.stroke();
    } else if (type === 'boots') {
      c.fillStyle = '#3dbb5c'; c.beginPath(); c.moveTo(38, 20); c.lineTo(66, 20); c.lineTo(66, 62); c.lineTo(104, 72); c.lineTo(104, 86); c.lineTo(38, 86); c.closePath(); c.fill();
      c.strokeStyle = '#555'; c.lineWidth = 6; c.beginPath();
      for (let i = 0; i < 4; i++) { c.moveTo(48, 92 + i * 9); c.lineTo(94, 96 + i * 9); }
      c.stroke();
    } else if (type === 'x2') {
      c.font = `76px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 10; c.strokeStyle = '#7a4a00'; c.strokeText('2X', 64, 70); c.fillStyle = '#ffd23a'; c.fillText('2X', 64, 70);
    } else if (type === 'shield') {
      c.fillStyle = '#1f9ed6'; c.beginPath(); c.moveTo(64, 14); c.lineTo(108, 30); c.quadraticCurveTo(106, 92, 64, 116); c.quadraticCurveTo(22, 92, 20, 30); c.closePath(); c.fill();
      c.fillStyle = '#4ff3ff'; c.beginPath(); c.arc(50, 60, 9, 0, 7); c.arc(78, 60, 9, 0, 7); c.fill();
    }
    c.restore();
  });
}
function buildPowerup(type) {
  const g = new THREE.Group();
  const bubble = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: POWERUP_INFO[type].color, transparent: true, opacity: 0.35 }));
  bubble.scale.setScalar(0.62); g.add(bubble);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(ring);
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: powerupIcon(type), depthTest: true }));
  icon.scale.setScalar(0.95); g.add(icon);
  g.userData.ring = ring;
  return g;
}

// =====================================================================
// SCENERY – Old West mining town
// =====================================================================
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
  if (side > 0) { // turn it around so the front faces the track from the right side
    const outer = new THREE.Group(); g.rotation.y = Math.PI; g.position.z = -w; outer.add(g);
    return { group: outer, length: w };
  }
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
  g.userData.spin = gear;
  g.userData.spin2 = wheel;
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

function pole() {
  const g = new THREE.Group();
  g.add(box(0.2, 7, 0.2, C.woodDark, 0, 3.5, 0));
  g.add(box(2.4, 0.18, 0.18, C.woodDark, 0, 6.6, 0));
  return { group: shadows(g), length: 0.5 };
}

function sceneryPiece(rng, side) {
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
function trackTexture() {
  const t = canvasTexture(128, 256, (c, w, h) => {
    c.fillStyle = '#8a6a4a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { c.fillStyle = Math.random() > 0.5 ? '#7a5a3c' : '#9c7c58'; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    for (let y = 0; y < h; y += 64) {
      c.fillStyle = '#6b3f1d'; c.fillRect(6, y + 18, w - 12, 26);
      c.fillStyle = '#8a5428'; c.fillRect(6, y + 18, w - 12, 8);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function sandTexture() {
  const t = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#f0c27a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = ['#e8b468', '#f6d092', '#dca45e'][i % 3]; c.fillRect(Math.random() * w, Math.random() * h, 4, 3); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function skyTexture() {
  return canvasTexture(4, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2f8fe8'); g.addColorStop(0.55, '#7cc8ff'); g.addColorStop(1, '#ffe3b0');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}

function backdrop(scene) {
  // distant mesas and puffy clouds (static – far away)
  const mesaMat = toon(0xd9774a), capMat = toon(0xb85a35);
  const rand = mulberry(7);
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const g = new THREE.Group();
    const r = 10 + rand() * 18, h = 8 + rand() * 16;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 7), mesaMat); m.position.y = h / 2; g.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 1.2, 7), capMat); c.position.y = h; g.add(c);
    g.position.set(side * (40 + rand() * 80), -1, -150 - rand() * 120);
    scene.add(g);
  }
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(G.sphere, cloudMat); const r = 4 + rand() * 5; s.scale.set(r * 1.4, r, r); s.position.set(j * 6 - 9, rand() * 3, 0); g.add(s); }
    g.position.set((rand() - 0.5) * 260, 45 + rand() * 30, -200 - rand() * 80);
    scene.add(g);
  }
}


// =====================================================================
export const RunawayTheme = {
  id: 'runaway',
  title: 'Runaway!',
  subtitle: 'The Great Escape',
  currency: 'Gears',
  colors: { fog: 0xffe3b0, hemiSky: 0xbfe4ff, hemiGround: 0xd9a066 },
  powerups: POWERUP_INFO,
  trainColors: TRAIN_COLORS,
  buildPlayer: buildMax,
  buildCompanion: buildBolt,
  buildChaser: buildPickle,
  buildObstacle(kind, opts = {}) {
    switch (kind) {
      case 'barrier': return buildBarrier();
      case 'beam': return buildBeam();
      case 'cart': return buildCart();
      case 'train': return buildTrain(opts.length, opts.color, opts.engine);
      case 'ramp': return buildRamp(opts.length, opts.height);
    }
  },
  buildCollectible: buildGear,
  buildPowerup,
  sceneryPiece,
  pole,
  trackTexture, sandTexture, skyTexture, backdrop,
};
