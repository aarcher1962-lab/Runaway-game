// Shared building blocks for the Abel's Alley art.
import * as THREE from 'three';
import { toon, outline, shadows, canvasTexture, mesh, mulberry } from '../../engine/toon.js';
export { THREE, toon, outline, shadows, canvasTexture, mesh, mulberry };

export const FONT = '"Lilita One", "Arial Black", sans-serif';
export const C = {
  skin: 0xffc796, jacket: 0xe8392b, shirt: 0xffffff, jeans: 0x2f6fd6, shoe: 0xff4a3d, sole: 0xffffff,
  cap: 0xe8392b, hair: 0x6b3a1e, pack: 0xffc21a, gold: 0xffc21a, wood: 0xb5763a, woodDark: 0x7a4a24,
  steel: 0xbcc6d4, rail: 0x9aa3ad,
};

// ---------- geometry shared by many objects ----------
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 20, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14),
};
export function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = mesh(G.box, toon(color), x, y, z); m.scale.set(w, h, d); return m;
}
export function ball(r, color, x = 0, y = 0, z = 0) {
  const m = mesh(G.sphere, toon(color), x, y, z); m.scale.setScalar(r); return m;
}
export function cylinder(r, h, color, x = 0, y = 0, z = 0) {
  const m = mesh(G.cyl, toon(color), x, y, z); m.scale.set(r, h, r); return m;
}
export function pivot(x, y, z, ...kids) { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach((k) => g.add(k)); return g; }

// ---------- gear shape (used for collectibles and decorations) ----------
export function gearShape(rOut = 0.42, rIn = 0.33, teeth = 10, hole = 0.13) {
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
export const gearGeo = new THREE.ExtrudeGeometry(gearShape(), { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
gearGeo.center();
// shared geometry is never disposed when scenery is recycled
for (const g of [G.box, G.sphere, G.cyl, gearGeo]) g.userData.keep = true;
export const gearMat = new THREE.MeshToonMaterial({ color: C.gold, emissive: 0x7a4a00, emissiveIntensity: 0.5, gradientMap: toon(0).gradientMap });

// ---------- sign textures ----------
export const signCache = new Map();
export function signTex(text, bg = '#7a3e1c', fg = '#ffe7a8', w = 512, h = 128) {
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
const planeGeos = new Map(), signMats = new Map();
export function signPlane(text, w, h, bg, fg) {
  w = Math.round(w * 4) / 4;
  const gk = w + 'x' + h, mk = text + bg + fg;
  if (!planeGeos.has(gk)) { const pg = new THREE.PlaneGeometry(w, h); pg.userData.keep = true; planeGeos.set(gk, pg); }
  if (!signMats.has(mk)) signMats.set(mk, new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg) }));
  const m = new THREE.Mesh(planeGeos.get(gk), signMats.get(mk));
  return m;
}

