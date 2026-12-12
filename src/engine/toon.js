// Shared cartoon-look helpers: toon materials, outlines, canvas textures.
import * as THREE from 'three';

const gradData = new Uint8Array([110, 190, 255]);
export const toonGradient = new THREE.DataTexture(gradData, 3, 1, THREE.RedFormat);
toonGradient.minFilter = toonGradient.magFilter = THREE.NearestFilter;
toonGradient.needsUpdate = true;

const cache = new Map();
// Cached toon material by color (and optional emissive glow)
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshToonMaterial({ color, gradientMap: toonGradient, ...opts }));
  }
  return cache.get(key);
}

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1a1020, side: THREE.BackSide });
// Inverted-hull outline: gives characters that thick cartoon edge.
export function outline(root, thickness = 0.06) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.noOutline && Math.max(o.scale.x, o.scale.y, o.scale.z) > 0.06) meshes.push(o); });
  for (const m of meshes) {
    m.geometry.computeBoundingSphere();
    const r = m.geometry.boundingSphere.radius || 1;
    const hull = new THREE.Mesh(m.geometry, outlineMat);
    hull.scale.setScalar(1 + thickness / r);
    hull.userData.noOutline = true;
    hull.castShadow = false;
    m.add(hull);
  }
  return root;
}

export function shadows(root, cast = true, receive = false) {
  root.traverse((o) => { if (o.isMesh && !o.userData.noOutline) { o.castShadow = cast; o.receiveShadow = receive; } });
  return root;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

// Small seeded random number generator
export function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
