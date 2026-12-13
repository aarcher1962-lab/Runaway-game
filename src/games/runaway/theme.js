// ABEL'S ALLEY – The Great Escape
// Theme pack: characters, obstacles, collectibles and power-ups. The five zones live in zones.js.
// Everything visual is built from simple shapes so it stays light on phones.
import { THREE, toon, outline, shadows, canvasTexture, mesh, FONT, C, G, box, ball, cylinder, pivot, gearGeo, gearMat, signTex, signPlane } from './parts.js';
import { ZONES, buildTunnel } from './zones.js';

// =====================================================================
// CHARACTERS
// =====================================================================
// One body plan, three outfits: Abel, Kami and Sheriff Abel.
const RED_HAIR = 0xe0561c;
const OUTFITS = {
  max: { torso: C.jacket, sleeve: C.jacket, front: C.shirt, pants: C.jeans, shoe: C.shoe, hair: RED_HAIR, hat: 'none', hatColor: C.jeans, pack: 'gear', freckles: true, tufts: true },
  // Kami the Mechanic: petite, long wavy blond hair, cut-off bib overalls, white sneakers
  rosie: { torso: 0x4a86d8, sleeve: 0xff8fb8, front: 0x4a86d8, pants: 0x4a86d8, shoe: 0xffffff, hair: 0xf5cf5a, hat: 'long', hatColor: 0xffe08a, pack: 'tools', overalls: true, shorts: true, shortSleeves: true, lashes: true, scale: 0.9, bow: 0xff3d9a, skip: true },
  sheriff: { torso: 0x8a5a2e, sleeve: 0xf2f0e6, front: 0x8a5a2e, pants: 0x3a5fa8, shoe: 0x5a3418, hair: RED_HAIR, freckles: true, tufts: true, hat: 'cowboy', hatColor: 0xb5763a, pack: 'none', star: true, scarf: 0xe8392b },
};

const crystalGem = new THREE.OctahedronGeometry(1, 0); crystalGem.userData.keep = true;
const glow2 = (c) => toon(c, { emissive: c, emissiveIntensity: 0.8 });

export function buildKid(id = 'max') {
  // id is one of OUTFITS, or an outfit object from another game
  const o = typeof id === 'object' ? id : (OUTFITS[id] || OUTFITS.max);
  const skin = o.skin || C.skin;
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);          // everything that leans
  const hips = pivot(0, 0.86, 0); body.add(hips);

  // torso
  hips.add(mesh(G.cap(0.27, 0.32), toon(o.torso), 0, 0.36, 0));
  hips.add(box(0.3, 0.42, 0.05, o.front, 0, 0.36, -0.25));
  if (o.overalls) {
    hips.add(box(0.3, 0.2, 0.05, o.sleeve, 0, 0.66, -0.24));                // shirt showing above the bib
    hips.add(box(0.14, 0.1, 0.02, 0x2f5fa8, 0, 0.42, -0.28));               // bib pocket
    [-0.12, 0.12].forEach((x) => { hips.add(box(0.07, 0.5, 0.05, 0x2f5fa8, x, 0.5, 0.27)); hips.add(ball(0.035, C.gold, x, 0.56, -0.28)); });
  }
  if (o.star) {                                                              // sheriff's vest + star
    hips.add(box(0.12, 0.42, 0.05, o.sleeve, 0, 0.38, -0.265));
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 5), toon(C.gold)); star.rotation.x = Math.PI / 2; star.position.set(-0.13, 0.48, -0.28); hips.add(star);
  }
  if (o.skirt) {        // a twirly skirt (o.skirt = color), with an optional trim color
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, o.gown ? 0.62 : 0.42, o.gown ? 0.8 : 0.36, 18, 1, true), toon(o.skirt));
    sk.material.side = THREE.DoubleSide; sk.position.y = o.gown ? -0.28 : 0.02; hips.add(sk);
    if (o.trim) { const tr = new THREE.Mesh(new THREE.TorusGeometry(o.gown ? 0.62 : 0.42, 0.03, 6, 24), toon(o.trim)); tr.rotation.x = Math.PI / 2; tr.position.y = o.gown ? -0.68 : -0.16; hips.add(tr); }
  }
  if (o.tail) {         // dino-suit tail
    for (let i = 0; i < 5; i++) hips.add(ball(0.16 - i * 0.025, o.tail, 0, 0.05 - i * 0.07, 0.3 + i * 0.13));
  }
  if (o.chestStar) {    // a star on the front of the shirt
    const sh = new THREE.Shape();
    for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.055 : 0.13; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), toon(o.chestStar)); st.rotation.y = Math.PI; st.position.set(0, 0.42, -0.27); hips.add(st);
  }
  if (o.scarf) hips.add(mesh(new THREE.TorusGeometry(0.17, 0.06, 6, 14), toon(o.scarf), 0, 0.66, 0)).children.at(-1).rotation.x = Math.PI / 2;
  // what we see from behind: a backpack
  if (o.pack === 'gear') {
    hips.add(box(0.46, 0.5, 0.2, C.pack, 0, 0.42, 0.3));
    const emblem = new THREE.Mesh(gearGeo, toon(0xff7a1a)); emblem.scale.setScalar(0.42); emblem.position.set(0, 0.44, 0.42); hips.add(emblem);
    hips.add(box(0.5, 0.12, 0.22, 0xd99a12, 0, 0.18, 0.3));
  } else if (o.pack === 'bag') {                        // explorer backpack with a dino footprint
    hips.add(box(0.44, 0.48, 0.2, o.packColor || 0x3dbb5c, 0, 0.42, 0.3));
    hips.add(box(0.46, 0.1, 0.22, 0x2a2a2a, 0, 0.62, 0.3));
    hips.add(ball(0.08, 0xffffff, 0, 0.38, 0.41));
    [-0.07, 0, 0.07].forEach((x) => hips.add(ball(0.035, 0xffffff, x * 1.1, 0.48, 0.405)));
  } else if (o.pack === 'tools') {
    hips.add(box(0.5, 0.1, 0.18, 0x7a4a24, 0, 0.06, 0.24));                 // tool belt
    const wrench = new THREE.Group(); wrench.add(box(0.07, 0.7, 0.05, C.steel, 0, 0, 0)); wrench.add(box(0.2, 0.12, 0.05, C.steel, 0, 0.36, 0));
    wrench.position.set(0.05, 0.45, 0.3); wrench.rotation.z = 0.6; hips.add(wrench);
  }

  // head
  const head = pivot(0, 0.86, 0); hips.add(head);
  let hairSwing = null;
  head.add(ball(0.34, skin, 0, 0.2, 0));
  head.add(ball(0.07, skin, -0.34, 0.18, 0)); head.add(ball(0.07, skin, 0.34, 0.18, 0)); // ears
  const hairBack = ball(0.33, o.hair, 0, 0.2, 0.06); hairBack.scale.set(0.34, 0.3, 0.32); head.add(hairBack);
  if (o.ponytail) {
    head.add(ball(0.14, o.hair, 0, 0.3, 0.36));
    const tail = mesh(G.cap(0.1, 0.3), toon(o.hair), 0, 0.12, 0.42); tail.rotation.x = 0.4; head.add(tail);
    head.add(ball(0.06, o.hatColor, 0, 0.3, 0.42));
  }
  if (o.hat === 'cap') {                                   // backwards cap
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(o.hatColor));
    dome.position.y = 0.27; head.add(dome);
    head.add(box(0.42, 0.05, 0.3, o.hatColor, 0, 0.28, 0.42));
    head.add(box(0.36, 0.04, 0.02, 0xffffff, 0, 0.36, 0.33));
  } else if (o.hat === 'none') {                          // no hat: a full mop of messy hair
    const mop = new THREE.Mesh(new THREE.SphereGeometry(0.365, 20, 10, 0, Math.PI * 2, 0, Math.PI / 1.9), toon(o.hair));
    mop.position.y = 0.23; mop.rotation.x = 0.6; head.add(mop);   // tipped back so the forehead shows
    [[0, 0.6, 0.02], [-0.14, 0.57, 0.08], [0.15, 0.57, 0.06], [-0.05, 0.55, 0.22], [0.1, 0.52, -0.16], [-0.2, 0.5, -0.1], [0.24, 0.48, 0.14]]
      .forEach(([x, y, z]) => { const t = ball(0.12, o.hair, x, y, z); t.scale.set(0.13, 0.1, 0.12); head.add(t); });
  } else if (o.hat === 'long') {                          // long wavy hair, no hat
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.365, 20, 10, 0, Math.PI * 2, 0, Math.PI / 1.9), toon(o.hair));
    top.position.y = 0.23; top.rotation.x = 0.55; head.add(top);
    // the long hair hangs from a pivot at the back of the head so it can bounce and swing
    hairSwing = pivot(0, 0.32, 0.18); head.add(hairSwing);
    const hp0 = hairSwing.position;
    const addHair = (r, col, x, y, z) => hairSwing.add(ball(r, col, x - hp0.x, y - hp0.y, z - hp0.z));
    // waves cascading down the back, in alternating shades
    for (let row = 0; row < 7; row++) {
      const y = 0.22 - row * 0.15, wob = row % 2 ? 0.05 : -0.05, r = 0.17 - row * 0.008;
      [-0.17, 0, 0.17].forEach((x, i) => addHair(r, (row + i) % 2 ? o.hair : o.hatColor, x + wob, y, 0.24 + row * 0.015));
    }
    // locks falling past the ears to the shoulders
    [-1, 1].forEach((sx) => { for (let i = 0; i < 5; i++) addHair(0.1, i % 2 ? o.hair : o.hatColor, sx * (0.31 + (i % 2) * 0.03), 0.22 - i * 0.13, 0.08 + i * 0.02); });
    if (o.tiara) {        // little sparkly tiara
      const ti = pivot(0, 0.5, -0.1); ti.rotation.x = -0.35; head.add(ti);
      ti.add(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 20, Math.PI), toon(C.gold))).children.at(-1).rotation.z = 0;
      [-0.14, 0, 0.14].forEach((x, i) => { const g = new THREE.Mesh(crystalGem, glow2(i === 1 ? 0xff5ad9 : 0x8ae8ff)); g.scale.set(0.05, i === 1 ? 0.1 : 0.07, 0.05); g.position.set(x, i === 1 ? 0.27 : 0.2, 0); ti.add(g); });
    }
    if (o.bow) {          // big pink bow on the back of her head – easy to spot from behind
      const bow = pivot(0, 0.47, 0.27); head.add(bow);
      [-1, 1].forEach((sx) => {
        const loop = ball(0.14, o.bow, sx * 0.13, 0.02, 0); loop.scale.set(0.15, 0.1, 0.07); loop.rotation.z = sx * 0.35; bow.add(loop);
        const tail = box(0.07, 0.18, 0.03, o.bow, sx * 0.06, -0.12, 0.02); tail.rotation.z = sx * 0.3; bow.add(tail);
      });
      bow.add(ball(0.065, 0xd81b78, 0, 0.01, 0.03));
    }
  } else if (o.hat === 'dinohood') {                      // dinosaur-suit hood with spikes and big eyes
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.39, 20, 12, 0, Math.PI * 2, 0, Math.PI / 1.7), toon(o.hatColor));
    hood.position.y = 0.2; hood.rotation.x = 0.75; head.add(hood);
    for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), toon(0xffc21a)); const a = 0.2 + i * 0.4; sp.position.set(0, 0.2 + Math.cos(a) * 0.4, Math.sin(a) * 0.4); sp.rotation.x = a; head.add(sp); }
    [-0.13, 0.13].forEach((x) => { head.add(ball(0.07, 0xffffff, x, 0.55, -0.12)); head.add(ball(0.035, 0x22140c, x, 0.56, -0.18)); });
  } else if (o.hat === 'sidetail') {                      // hair pulled back into a ponytail on her right, with a bow
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.365, 20, 10, 0, Math.PI * 2, 0, Math.PI / 1.9), toon(o.hair));
    top.position.y = 0.23; top.rotation.x = 0.55; head.add(top);
    hairSwing = pivot(0.2, 0.34, 0.26); head.add(hairSwing);
    for (let i = 0; i < 7; i++) {
      const r = 0.13 - i * 0.008;
      hairSwing.add(ball(r, o.hair, 0.05 + Math.sin(i * 0.5) * 0.04, -i * 0.13, 0.04 - i * 0.01));
    }
    hairSwing.add(ball(0.06, o.hair, 0.05, -0.95, 0.0));   // curled tip
    // white bow with red squiggles where the ponytail is tied
    const bow = pivot(0.2, 0.4, 0.28); head.add(bow);
    [-1, 1].forEach((sx) => { const l = ball(0.1, 0xffffff, sx * 0.1, 0, 0); l.scale.set(0.11, 0.08, 0.05); l.rotation.z = sx * 0.4; bow.add(l);
      bow.add(box(0.1, 0.015, 0.055, o.bowAccent || 0xd7262e, sx * 0.1, 0.02, 0)); });
    bow.add(ball(0.04, o.bowAccent || 0xd7262e, 0, 0, 0.03));
  } else if (o.hat === 'bucket') {                        // outdoorsman's bucket hat
    head.add(cylinder(0.36, 0.3, o.hatColor, 0, 0.44, 0));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.14, 20, 1, true), toon(o.hatColor)); brim.material.side = THREE.DoubleSide; brim.position.y = 0.3; head.add(brim);
    head.add(cylinder(0.365, 0.06, o.hatBand || 0x5a4a2a, 0, 0.36, 0));
  } else if (o.hat === 'pith') {                          // explorer's pith helmet
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(o.hatColor)); dome.position.y = 0.3; head.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.08, 20, 1, true), toon(o.hatColor)); brim.material.side = THREE.DoubleSide; brim.position.y = 0.28; head.add(brim);
    head.add(cylinder(0.405, 0.06, o.hatBand || 0x5a3418, 0, 0.34, 0));
  } else if (o.hat === 'blazecap') {                      // blaze-orange hunting cap, worn forward
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(o.hatColor)); dome.position.y = 0.27; head.add(dome);
    head.add(box(0.42, 0.05, 0.3, o.hatColor, 0, 0.3, -0.42));
  } else if (o.hat === 'tophat') {                        // showstopper top hat
    head.add(cylinder(0.5, 0.04, 0x1a1a24, 0, 0.47, 0));
    head.add(cylinder(0.27, 0.5, 0x1a1a24, 0, 0.73, 0));
    head.add(cylinder(0.275, 0.08, o.hatColor || 0xff3d9a, 0, 0.53, 0));
  } else if (o.hat === 'cowboy') {
    head.add(cylinder(0.62, 0.05, o.hatColor, 0, 0.42, 0));
    head.add(cylinder(0.3, 0.32, o.hatColor, 0, 0.6, 0));
    head.add(cylinder(0.31, 0.07, 0x5a3418, 0, 0.48, 0));
  } else if (o.hat === 'bandana') {
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.355, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), toon(o.hatColor));
    top.position.y = 0.24; head.add(top);
    const goggles = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.035, 6, 24), toon(0x5a3418)); goggles.rotation.x = Math.PI / 2; goggles.position.y = 0.33; head.add(goggles);
    [-0.12, 0.12].forEach((x) => head.add(ball(0.075, 0x58d6ff, x, 0.4, -0.29)));
  }
  // face (seen on the menu screen)
  const eb = o.bigEyes ? 1.25 : 1;   // big eyes option
  [-0.12, 0.12].forEach((x) => {
    const w = ball(0.085, 0xffffff, x, 0.27, -0.28); w.scale.set(0.075 * eb, 0.095 * eb, 0.06); head.add(w);
    if (o.eyes) { const iris = ball(0.05, o.eyes, x * 1.05, 0.26, -0.322); iris.scale.set(0.05 * eb, 0.055 * eb, 0.03); head.add(iris); }
    head.add(ball(o.eyes ? 0.03 * eb : 0.048, 0x22140c, x * 1.05, 0.26, -0.338));
    head.add(ball(0.016, 0xffffff, x * 1.05 + 0.015, 0.28, -0.37));
  });
  if (o.dimples) [-0.1, 0.1].forEach((x) => head.add(ball(0.018, 0xd9825a, x, 0.08, -0.31)));
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI), toon(0x7a2a1a));
  smile.rotation.z = Math.PI; smile.position.set(0, 0.1, -0.3); smile.userData.noOutline = true; head.add(smile);
  head.add(ball(0.04, 0xffa070, 0, 0.17, -0.34)); // nose
  if (o.freckles) {   // a sprinkle of freckles across both cheeks and the nose
    const fm = 0xc0602e;
    [[-0.17, 0.15], [-0.21, 0.12], [-0.14, 0.11], [-0.19, 0.18], [-0.24, 0.16], [-0.06, 0.2], [0.06, 0.2]].forEach(([x, y]) => {
      for (const sx of x < -0.1 ? [1, -1] : [1]) {
        const px = x * sx, z = -Math.sqrt(Math.max(0, 0.34 * 0.34 - px * px - (y - 0.2) * (y - 0.2))) - 0.004;
        head.add(ball(0.016, fm, px, y, z));
      }
    });
  }
  if (o.lashes) {     // eyelashes and rosy cheeks
    [-1, 1].forEach((sx) => {
      [-0.035, 0, 0.035].forEach((dx, i) => { const l = box(0.012, 0.05, 0.012, 0x22140c, sx * 0.12 + sx * dx * 1.2, 0.37, -0.3); l.rotation.z = -sx * (0.5 - i * 0.5) - sx * 0.2; head.add(l); });
      const ch = ball(0.05, 0xff9a9a, sx * 0.2, 0.15, -0.27); ch.scale.set(0.055, 0.035, 0.03); head.add(ch);
    });
  }
  if (o.tufts) {      // red hair sticking out from under the hat: sideburns, fringe and back
    [[-0.29, 0.38, 0.1], [0.29, 0.38, 0.1], [-0.27, 0.3, 0.2], [0.27, 0.3, 0.2]].forEach(([x, y, z]) => head.add(ball(0.11, o.hair, x, y, z)));
    [[-0.13, 0.47, -0.25], [0.02, 0.49, -0.26], [0.16, 0.46, -0.24]].forEach(([x, y, z]) => { const t = ball(0.1, o.hair, x, y, z); t.scale.set(0.11, 0.07, 0.08); head.add(t); });
    [[-0.16, 0.12, 0.27], [0, 0.1, 0.3], [0.16, 0.12, 0.27], [-0.08, 0.02, 0.27], [0.08, 0.02, 0.27]].forEach(([x, y, z]) => head.add(ball(0.11, o.hair, x, y, z)));
  }

  // arms
  const arms = [-1, 1].map((s) => {
    const sh = pivot(s * 0.38, 0.56, 0); hips.add(sh);
    sh.add(mesh(G.cap(0.1, 0.32), toon(o.shortSleeves ? skin : o.sleeve), 0, -0.22, 0));
    if (o.shortSleeves) sh.add(mesh(G.cap(0.115, 0.08), toon(o.sleeve), 0, -0.05, 0));
    sh.add(ball(0.1, skin, 0, -0.5, 0));
    return sh;
  });
  // legs
  const legs = [-1, 1].map((s) => {
    const hp = pivot(s * 0.15, 0, 0); hips.add(hp);
    if (o.shorts) {     // bare legs below frayed cut-off shorts
      hp.add(mesh(G.cap(0.105, 0.42), toon(skin), 0, -0.36, 0));
      hp.add(cylinder(0.14, 0.22, o.pants, 0, -0.1, 0));
      hp.add(cylinder(0.145, 0.04, 0xa8c8f0, 0, -0.22, 0));
      hp.add(box(0.2, 0.06, 0.2, 0xffffff, 0, -0.62, -0.02));                 // socks peeking out
    } else hp.add(mesh(G.cap(0.12, 0.42), toon(o.pants), 0, -0.36, 0));
    hp.add(box(0.2, 0.14, 0.36, o.shoe, 0, -0.73, -0.06));
    hp.add(box(0.21, 0.05, 0.37, o.sole || (o.shoe === 0xffffff ? 0xd8dde6 : C.sole), 0, -0.8, -0.06));
    if (o.hightops) {   // high-top sneakers: white toe cap and laces, tall ankle
      hp.add(box(0.205, 0.1, 0.08, 0xffffff, 0, -0.76, -0.22));
      hp.add(cylinder(0.11, 0.16, o.shoe, 0, -0.62, 0));
      [-0.6, -0.66].forEach((y) => hp.add(box(0.14, 0.018, 0.02, 0xffffff, 0, y, -0.11)));
    }
    if (o.shoe === 0xffffff) hp.add(box(0.12, 0.02, 0.14, 0xff8fb8, 0, -0.655, -0.12));  // laces
    return hp;
  });
  outline(root, 0.045);
  shadows(root, true, false);
  if (o.scale) root.scale.setScalar(o.scale);
  if (o.build) root.scale.set(...o.build);   // e.g. [0.92, 1.12, 0.92] for tall and slender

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
      if (o.skip) {       // a happy skip: knees up high, a little hop on every step
        const k = (v) => (v > 0 ? v * 1.5 : v * 0.5);
        legs[0].rotation.x = k(s); legs[1].rotation.x = k(-s);
        arms[0].rotation.x = -s * 1.2; arms[1].rotation.x = s * 1.2;
        arms[0].rotation.z = -0.4; arms[1].rotation.z = 0.4;
        hips.position.y = 0.86 + Math.pow(Math.abs(Math.sin(phase)), 0.6) * 0.22;
        body.rotation.x = -0.05;
        body.rotation.z = Math.sin(phase) * 0.08;
      }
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
    if (hairSwing) {      // bouncy hair: flows back and swings side to side with each step
      let rx = -Math.sin(t * 2) * 0.04, rz = Math.sin(t * 1.3) * 0.04;
      if (state === 'run') { rx = -0.22 - Math.abs(Math.sin(phase)) * 0.22; rz = Math.sin(phase) * 0.16; }
      else if (state === 'jump') rx = -0.6;
      else if (state === 'slide') rx = -0.9;
      else if (state === 'stumble') rz = Math.sin(phase * 2) * 0.3;
      const k = Math.min(1, dt * 14);
      hairSwing.rotation.x += (rx - hairSwing.rotation.x) * k;
      hairSwing.rotation.z += (rz - hairSwing.rotation.z) * k;
    }
  }
  return { group: root, animate, shoes: legs };
}

export function buildBolt() {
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
export function buildPickle() {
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

let plankMats = null;
export function buildBarrier() {
  const g = new THREE.Group();
  [-0.95, 0.95].forEach((x) => g.add(box(0.16, 1.0, 0.16, C.woodDark, x, 0.5, -0.2)));
  if (!plankMats) {
    const plankTex = canvasTexture(256, 64, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e8392b'; c.beginPath(); c.moveTo(i * 40 - 20, h); c.lineTo(i * 40 + 12, 0); c.lineTo(i * 40 + 44, 0); c.lineTo(i * 40 + 12, h); c.fill(); }
  });
    const m = new THREE.MeshToonMaterial({ map: plankTex });
    plankMats = [toon(0xffffff), toon(0xffffff), toon(0xffffff), toon(0xffffff), m, m];
  }
  const plank = new THREE.Mesh(G.box, plankMats);
  plank.scale.set(2.1, 0.42, 0.12); plank.position.set(0, 0.72, -0.2); g.add(plank);
  g.add(box(2.0, 0.12, 0.1, C.wood, 0, 0.3, -0.2));
  return shadows(g);
}

let beamMats = null;
export function buildBeam() {
  const g = new THREE.Group();
  [-1.12, 1.12].forEach((x) => g.add(box(0.2, 3.0, 0.2, C.woodDark, x, 1.5, -0.2)));
  g.add(box(2.5, 0.22, 0.26, C.wood, 0, 2.92, -0.2));
  beamMats = beamMats || [toon(0x222222), toon(0x222222), toon(0x222222), toon(0x222222),
    new THREE.MeshToonMaterial({ map: signTex('LOW BRIDGE', '#ffcc1a', '#2a1a0a') }), toon(0x7a4a24)];
  const sign = new THREE.Mesh(G.box, beamMats);
  sign.scale.set(2.2, 0.8, 0.14); sign.position.set(0, 1.62, -0.2); g.add(sign);
  // chains
  [-0.8, 0.8].forEach((x) => g.add(box(0.04, 0.84, 0.04, 0x555555, x, 2.42, -0.2)));
  return shadows(g);
}

export function buildCart() {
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

export function buildTrain(length, color, isEngine, labels = {}) {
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
    // red boiler front with a dark center, so it never looks like a gold gear or coin
    const ring = cylinder(0.98, 0.2, 0xd7262e, 0, 1.65, 3.2); ring.rotation.x = Math.PI / 2; g.add(ring);
    const hub = cylinder(0.5, 0.24, 0x2b2b33, 0, 1.65, 3.22); hub.rotation.x = Math.PI / 2; g.add(hub);
    g.add(cylinder(0.3, 1.1, 0x2b2b33, 0, 2.9, 2.2));
    g.add(cylinder(0.45, 0.25, 0x2b2b33, 0, 3.5, 2.2));
    const lamp = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); lamp.scale.setScalar(0.3); lamp.position.set(0, 2.55, 3.25); g.add(lamp);
    const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.0, 4, 1), toon(0xd7262e));
    catcher.rotation.set(-Math.PI / 2, Math.PI / 4, 0); catcher.scale.set(1, 1, 0.5); catcher.position.set(0, 0.5, 3.4); g.add(catcher);
    g.userData.frontExtra = 3.9; // engine sticks out in front of the car body
  }
  const label = signPlane(isEngine ? (labels.engine || 'RUNAWAY EXPRESS') : (labels.car || 'GEARTOWN LINE'), Math.min(5, length * 0.5), 0.5, labels.bg || '#2b2b33', labels.fg || '#ffd23a');
  label.rotation.y = Math.PI / 2; label.position.set(1.19, 2.2, -length / 2); g.add(label);
  const label2 = label.clone(); label2.rotation.y = -Math.PI / 2; label2.position.x = -1.19; g.add(label2);
  return shadows(g);
}

export function buildRamp(length, height) {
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

export const POWERUP_INFO = {
  magnet: { label: 'Gear Magnet', color: '#e8392b', dur: 10, step: 3 },
  boots: { label: 'Spring Boots', color: '#3dbb5c', dur: 10, step: 3 },
  x2: { label: 'Double Score', color: '#ffb81c', dur: 12, step: 3 },
  shield: { label: 'Bolt Shield', color: '#1f9ed6', dur: 20, step: 6 },
};
const iconCache = new Map();
export function powerupIcon(type, size = 128) {
  const key = type + size;
  if (iconCache.has(key)) return iconCache.get(key);
  const tex = canvasTexture(size, size, (c, w) => {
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
  iconCache.set(key, tex);
  return tex;
}
export function buildPowerup(type) {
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
export const CHARACTERS = [
  { id: 'max', name: 'Abel', blurb: 'The mischievous inventor', cost: 0, color: '#e8392b' },
  { id: 'rosie', name: 'Kami', blurb: 'Kami the Mechanic', cost: 1200, color: '#f5cf5a' },
  { id: 'sheriff', name: 'Sheriff Abel', blurb: 'Abel in his Old West best', cost: 2500, color: '#b5763a' },
];

export const RunawayTheme = {
  id: 'runaway',
  title: "Abel's Alley",
  subtitle: 'The Great Escape',
  currency: 'Gears',
  powerups: POWERUP_INFO,
  characters: CHARACTERS,
  zones: ZONES,
  zoneLength: 1000,
  tunnelLength: 30,
  buildTunnel,
  buildPlayer: (id) => buildKid(id),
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
  powerupIcon,
};
