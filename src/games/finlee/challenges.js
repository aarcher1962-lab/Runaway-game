// Indiana Finn's challenge stops: quick tap-to-play mini-games that pause the run.
// Each one draws a cartoon scene on a 2D canvas and resolves with the coins earned.
const FONT = '"Lilita One", "Arial Black", sans-serif';
const rand = (a, b) => a + Math.random() * (b - a);
const ORDER = ['targets', 'fishing', 'hunt', 'clays'];

export const CHALLENGES = {
  targets: { title: 'Target Range', how: 'Tap the bullseyes and tin cans before they disappear!', secs: 25 },
  fishing: { title: 'Fishing Hole', how: 'Tap to cast. When the bobber dips, tap fast! Then hold to reel, but let go if the line turns red.', secs: 45 },
  hunt: { title: 'Big Woods Hunt', how: 'Deer, turkeys and ducks are on the move. Tap them to bag them!', secs: 25 },
  clays: { title: 'Clay Pigeons', how: 'Pull! Tap the orange clays as they fly across the sky.', secs: 25 },
};

export function challengeFor(n) { return ORDER[(n - 1) % ORDER.length]; }

// ------------------------------------------------------------------
export function runChallenge(kind, { audio } = {}) {
  return new Promise((resolve) => {
    const info = CHALLENGES[kind];
    const wrap = document.createElement('div');
    wrap.className = 'challenge';
    wrap.innerHTML = `<canvas></canvas>
      <div class="chud"><b class="ctime"></b><b class="cscore">0</b></div>
      <div class="ccard"><small>Challenge stop</small><h2>${info.title}</h2><p>${info.how}</p><button class="btn go cstart">Start!</button></div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('canvas'), g = cv.getContext('2d');
    const card = wrap.querySelector('.ccard');
    let W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);

    const game = GAMES[kind]();
    let state = 'intro', t0 = 0, last = performance.now(), score = 0, coins = 0, raf = 0;
    const pops = [];   // floating "+10" texts and sparkles
    const api = {
      get W() { return W; }, get H() { return H; },
      hit(x, y, pts, label) { score += pts; coins += Math.max(1, Math.round(pts / 2)); pops.push({ x, y, t: 0, text: label || `+${pts}` }); audio && audio.gear(4); },
      miss() {},
      bang() { audio && audio.hiss(0.12, 0.25, 0, 600); },
      sound(f, d = 0.15) { audio && audio.tone(f, d, 'square', 0.1); },
    };

    wrap.querySelector('.cstart').onclick = () => {
      audio && audio.unlock();
      card.classList.add('hidden'); state = 'play'; t0 = performance.now();
      game.start && game.start(api);
    };
    cv.addEventListener('pointerdown', (e) => { if (state === 'play') game.tap(e.clientX, e.clientY, api); });
    cv.addEventListener('pointerup', (e) => { if (state === 'play' && game.release) game.release(api); });

    function finish() {
      state = 'done';
      const msg = game.summary ? game.summary(score) : `${score} points`;
      card.innerHTML = `<small>${info.title}</small><h2>Nice shooting!</h2><p>${msg}</p><p class="cbig">+${coins} coins</p><button class="btn go cdone">Back to the trail</button>`;
      if (kind === 'fishing') card.querySelector('h2').textContent = 'Nice fishing!';
      card.classList.remove('hidden');
      card.querySelector('.cdone').onclick = () => {
        cancelAnimationFrame(raf); removeEventListener('resize', size); wrap.remove();
        resolve({ coins, points: score, title: info.title });
      };
      audio && audio.powerup();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const left = state === 'play' ? Math.max(0, info.secs - (now - t0) / 1000) : info.secs;
      if (state === 'play') game.update(dt, api);
      game.draw(g, api, now / 1000);
      // pops
      for (const p of pops) p.t += dt;
      for (let i = pops.length - 1; i >= 0; i--) if (pops[i].t > 0.9) pops.splice(i, 1);
      g.textAlign = 'center'; g.font = `28px ${FONT}`; g.lineWidth = 6; g.strokeStyle = '#1a1020';
      for (const p of pops) { g.globalAlpha = 1 - p.t / 0.9; const y = p.y - p.t * 60; g.strokeText(p.text, p.x, y); g.fillStyle = p.miss ? '#ffffff' : '#ffd23a'; g.fillText(p.text, p.x, y); }
      g.globalAlpha = 1;
      wrap.querySelector('.ctime').textContent = Math.ceil(left) + 's';
      wrap.querySelector('.cscore').textContent = score;
      if (state === 'play' && (left <= 0 || (game.over && game.over()))) finish();
    }
    raf = requestAnimationFrame(frame);
  });
}

// ------------------------------------------------------------------
// shared drawing helpers
function sky(g, W, H, top, bottom, horizon = 0.55) {
  const gr = g.createLinearGradient(0, 0, 0, H * horizon); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function hills(g, W, H, y, color, amp = 30, phase = 0) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / 90 + phase) * amp + Math.sin(x / 37 + phase * 2) * amp * 0.3);
  g.lineTo(W, H); g.fill();
}
function pine(g, x, y, s, col = '#2e6a4a') {
  g.fillStyle = '#6a4a3a'; g.fillRect(x - 4 * s, y - 10 * s, 8 * s, 14 * s);
  g.fillStyle = col;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, y - (60 - i * 14) * s - 20 * s); g.lineTo(x - (26 - i * 4) * s, y - (20 + i * 0) * s - i * 14 * s + 10 * s); g.lineTo(x + (26 - i * 4) * s, y - (20) * s - i * 14 * s + 10 * s); g.fill(); }
}
function bush(g, x, y, s) {
  g.fillStyle = '#3a8a3a';
  [[-30, 0, 30], [0, -14, 36], [30, 0, 30], [12, 6, 26], [-14, 8, 24]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); });
  g.fillStyle = '#4aa84a'; g.beginPath(); g.arc(x - 6 * s, y - 20 * s, 14 * s, 0, 7); g.fill();
}
function outlineCircle(g, x, y, r, fill, stroke = '#1a1020', lw = 3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
function crosshair(g, x, y, t) {
  if (t > 0.25) return;
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 18, 0, 7); g.moveTo(x - 26, y); g.lineTo(x + 26, y); g.moveTo(x, y - 26); g.lineTo(x, y + 26); g.stroke();
  g.font = `22px ${FONT}`; g.fillStyle = '#ffd23a'; g.strokeStyle = '#1a1020'; g.lineWidth = 5; g.textAlign = 'center'; g.strokeText('POW!', x + 34, y - 24); g.fillText('POW!', x + 34, y - 24);
}

// ------------------------------------------------------------------
const GAMES = {
  // ---------- Target range: bullseyes pop up, tin cans sit on the fence ----------
  targets() {
    const items = []; let spawn = 0; let shot = null;
    return {
      update(dt, a) {
        spawn -= dt;
        if (spawn <= 0) {
          spawn = rand(0.5, 1.0);
          if (Math.random() < 0.55) items.push({ kind: 'bull', x: rand(0.15, 0.85) * a.W, y: rand(0.35, 0.62) * a.H, r: rand(26, 40), life: rand(1.6, 2.6), t: 0, dx: Math.random() < 0.4 ? rand(-60, 60) : 0 });
          else items.push({ kind: 'can', x: rand(0.1, 0.9) * a.W, y: a.H * 0.7, r: 22, life: rand(2.2, 3.2), t: 0, dx: 0, col: ['#e8392b', '#3d8ef0', '#3dbb5c', '#ffc21a'][Math.floor(Math.random() * 4)] });
        }
        for (const it of items) { it.t += dt; it.x += it.dx * dt; if (it.flying) { it.vy += 900 * dt; it.y += it.vy * dt; it.x += it.vx * dt; it.spin += dt * 12; } }
        for (let i = items.length - 1; i >= 0; i--) if ((!items[i].flying && items[i].t > items[i].life) || items[i].y > a.H + 60) items.splice(i, 1);
        if (shot) shot.t += dt;
      },
      tap(x, y, a) {
        a.bang(); shot = { x, y, t: 0 };
        for (const it of items) {
          if (it.flying) continue;
          const d = Math.hypot(x - it.x, y - (it.kind === 'can' ? it.y - 22 : it.y));
          if (d < it.r + 8) {
            if (it.kind === 'bull') { const pts = d < it.r * 0.3 ? 25 : d < it.r * 0.65 ? 15 : 10; a.hit(it.x, it.y - 30, pts, pts === 25 ? 'Bullseye! +25' : `+${pts}`); it.t = it.life; }
            else { it.flying = true; it.vy = -520; it.vx = rand(-160, 160); it.spin = 0; a.hit(it.x, it.y - 50, 10); }
            return;
          }
        }
        a.miss(x, y);
      },
      draw(g, a, time) {
        const { W, H } = a;
        sky(g, W, H, '#5ab0f0', '#c8ecff');
        hills(g, W, H, H * 0.5, '#6aa84a', 20, 1); hills(g, W, H, H * 0.58, '#5a9a3a', 14, 3);
        for (let i = 0; i < 6; i++) pine(g, (i + 0.5) * W / 6, H * 0.56, 0.9);
        g.fillStyle = '#c8a870'; g.fillRect(0, H * 0.72, W, H * 0.28);           // dirt range
        g.fillStyle = '#8a5a2e'; g.fillRect(0, H * 0.7, W, 10); for (let x = 10; x < W; x += 60) g.fillRect(x, H * 0.66, 10, 50);   // fence
        for (const it of items) {
          const pop = Math.min(1, it.t * 6, (it.life - it.t) * 6);
          if (it.kind === 'bull' && !it.flying) {
            g.save(); g.translate(it.x, it.y); g.scale(1, Math.max(0.05, pop));
            g.fillStyle = '#8a5a2e'; g.fillRect(-4, 0, 8, it.r * 2.2);
            [1, 0.75, 0.5, 0.25].forEach((k, i) => outlineCircle(g, 0, 0, it.r * k, i % 2 ? '#ffffff' : '#e8392b', '#1a1020', i ? 1.5 : 3));
            g.restore();
          } else if (it.kind === 'can') {
            g.save(); g.translate(it.x, it.y - 22); if (it.flying) g.rotate(it.spin);
            g.fillStyle = it.col; g.strokeStyle = '#1a1020'; g.lineWidth = 3; g.beginPath(); g.roundRect(-14, -22, 28, 44, 4); g.fill(); g.stroke();
            g.fillStyle = '#e8e8ee'; g.fillRect(-14, -22, 28, 6); g.fillRect(-14, 16, 28, 6);
            g.restore();
          }
        }
        if (shot) crosshair(g, shot.x, shot.y, shot.t);
      },
      summary: (s) => `You scored ${s} points at the range.`,
    };
  },

  // ---------- Clay pigeons: orange discs arc across the sky ----------
  clays() {
    const clays = [], bits = []; let spawn = 0.6, shot = null, hits = 0;
    return {
      update(dt, a) {
        spawn -= dt;
        if (spawn <= 0) {
          spawn = rand(0.7, 1.3);
          const fromLeft = Math.random() < 0.5;
          clays.push({ x: fromLeft ? -20 : a.W + 20, y: a.H * 0.75, vx: (fromLeft ? 1 : -1) * rand(180, 300) * (a.W / 400), vy: -rand(520, 680) * (a.H / 800), t: 0 });
          a.sound(180, 0.08);
        }
        for (const c of clays) { c.t += dt; c.vy += 380 * (a.H / 800) * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
        for (let i = clays.length - 1; i >= 0; i--) if (clays[i].y > a.H + 40) clays.splice(i, 1);
        for (const b of bits) { b.t += dt; b.vy += 600 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
        for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t > 1.2) bits.splice(i, 1);
        if (shot) shot.t += dt;
      },
      tap(x, y, a) {
        a.bang(); shot = { x, y, t: 0 };
        for (let i = 0; i < clays.length; i++) {
          const c = clays[i];
          if (Math.hypot(x - c.x, y - c.y) < 42) {
            hits++;
            for (let k = 0; k < 7; k++) bits.push({ x: c.x, y: c.y, vx: rand(-200, 200), vy: rand(-300, 50), t: 0, r: rand(4, 9) });
            clays.splice(i, 1); a.hit(x, y - 30, 15); return;
          }
        }
        a.miss(x, y);
      },
      draw(g, a) {
        const { W, H } = a;
        sky(g, W, H, '#ff9a5a', '#ffe0a8', 0.75);
        hills(g, W, H, H * 0.68, '#8a6a4a', 25, 2); hills(g, W, H, H * 0.78, '#6a8a3a', 12, 5);
        for (const c of clays) { g.save(); g.translate(c.x, c.y); g.scale(1, 0.45); outlineCircle(g, 0, 0, 20, '#ff7a1a'); g.restore(); }
        g.fillStyle = '#ff7a1a'; for (const b of bits) { g.globalAlpha = 1 - b.t / 1.2; g.fillRect(b.x, b.y, b.r, b.r * 0.6); } g.globalAlpha = 1;
        if (shot) crosshair(g, shot.x, shot.y, shot.t);
      },
      summary: () => `You broke ${hits} clay${hits === 1 ? '' : 's'}!`,
    };
  },

  // ---------- Hunt: cartoon deer and turkeys from the bushes, ducks overhead ----------
  hunt() {
    const animals = []; let spawn = 0.4, shot = null; const bag = { deer: 0, turkey: 0, duck: 0 };
    const bushes = [0.2, 0.5, 0.8].map((k, i) => ({ k, y: 0.6 + (i % 2) * 0.08 }));
    return {
      update(dt, a) {
        spawn -= dt;
        if (spawn <= 0) {
          spawn = rand(0.8, 1.5);
          const r = Math.random();
          if (r < 0.35) { const dir = Math.random() < 0.5 ? 1 : -1; animals.push({ kind: 'duck', x: dir > 0 ? -40 : a.W + 40, y: rand(0.12, 0.32) * a.H, vx: dir * rand(140, 220), t: 0, dir }); }
          else { const b = bushes[Math.floor(Math.random() * 3)]; const dir = Math.random() < 0.5 ? 1 : -1; animals.push({ kind: r < 0.7 ? 'deer' : 'turkey', x: b.k * a.W, y: b.y * a.H + 10, vx: dir * rand(50, 90), t: 0, dir, life: rand(2.2, 3.2) }); }
        }
        for (const an of animals) { an.t += dt; if (!an.down) an.x += an.vx * dt; else an.y -= 60 * dt; }
        for (let i = animals.length - 1; i >= 0; i--) { const an = animals[i]; if ((an.life && an.t > an.life) || an.x < -80 || an.x > a.W + 80 || (an.down && an.t - an.down > 0.6)) animals.splice(i, 1); }
        if (shot) shot.t += dt;
      },
      tap(x, y, a) {
        a.bang(); shot = { x, y, t: 0 };
        for (const an of animals) {
          if (an.down) continue;
          const hy = an.kind === 'duck' ? an.y : an.y - (an.kind === 'deer' ? 50 : 30);
          if (Math.hypot(x - an.x, y - hy) < (an.kind === 'deer' ? 50 : 36)) {
            an.down = an.t; bag[an.kind]++;
            const pts = an.kind === 'duck' ? 20 : an.kind === 'deer' ? 30 : 20;
            a.hit(an.x, hy - 40, pts, { deer: 'Big buck! +30', turkey: 'Gobble! +20', duck: 'Quack! +20' }[an.kind]);
            return;
          }
        }
        a.miss(x, y);
      },
      draw(g, a, time) {
        const { W, H } = a;
        sky(g, W, H, '#6ab8f0', '#e0f4ff');
        hills(g, W, H, H * 0.45, '#7a9a5a', 26, 0.5);
        for (let i = 0; i < 9; i++) pine(g, (i + 0.3) * W / 8, H * 0.5, 0.8, i % 2 ? '#2e6a4a' : '#3a7a4a');
        g.fillStyle = '#8ab84a'; g.fillRect(0, H * 0.55, W, H * 0.45);
        // tree stand on the left edge for flavor
        g.fillStyle = '#6a4a3a'; g.fillRect(8, H * 0.3, 10, H * 0.4); g.fillRect(4, H * 0.3, 60, 8);
        const drawAnimal = (an) => {
          const f = an.down ? 1 - Math.min(1, (an.t - an.down) / 0.6) : 1;
          g.save(); g.translate(an.x, an.y); g.scale(an.dir, 1); g.globalAlpha = f;
          if (an.kind === 'deer') {
            const leg = Math.sin(an.t * 10) * 6;
            g.fillStyle = '#a8703a'; g.strokeStyle = '#1a1020'; g.lineWidth = 3;
            [[-22, leg], [-10, -leg], [14, leg], [24, -leg]].forEach(([lx, s]) => { g.fillRect(lx - 3, -26, 6, 28); g.fillRect(lx - 3 + s * 0.3, -4, 6, 6); });
            g.beginPath(); g.ellipse(0, -40, 36, 18, 0, 0, 7); g.fill(); g.stroke();
            g.fillStyle = '#fff'; g.beginPath(); g.arc(-36, -44, 7, 0, 7); g.fill();
            g.fillStyle = '#a8703a'; g.beginPath(); g.ellipse(34, -66, 12, 10, -0.4, 0, 7); g.fill(); g.stroke();
            g.fillRect(24, -62, 10, 20);
            g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, -74); g.lineTo(26, -96); g.moveTo(28, -86); g.lineTo(18, -92); g.moveTo(38, -74); g.lineTo(44, -96); g.moveTo(42, -86); g.lineTo(52, -92); g.stroke();
            g.fillStyle = '#1a1020'; g.beginPath(); g.arc(40, -68, 2.5, 0, 7); g.fill();
          } else if (an.kind === 'turkey') {
            ['#8a4a2a', '#c87a3a', '#e8b04a', '#c87a3a', '#8a4a2a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(-14, -40, 9, 26, -0.9 + i * 0.45, 0, 7); g.fill(); });
            g.fillStyle = '#5a3a2a'; g.strokeStyle = '#1a1020'; g.lineWidth = 3; g.beginPath(); g.arc(0, -26, 18, 0, 7); g.fill(); g.stroke();
            g.fillStyle = '#8aa8c8'; g.beginPath(); g.arc(14, -48, 8, 0, 7); g.fill(); g.stroke();
            g.fillStyle = '#e8392b'; g.fillRect(18, -46, 4, 12);
            g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(21, -50); g.lineTo(30, -47); g.lineTo(21, -44); g.fill();
            g.strokeStyle = '#ffc21a'; g.beginPath(); g.moveTo(-4, -10); g.lineTo(-4, 4); g.moveTo(6, -10); g.lineTo(6, 4); g.stroke();
          } else {
            const flap = Math.sin(an.t * 16) * 14;
            g.fillStyle = '#8a6a4a'; g.strokeStyle = '#1a1020'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 22, 12, 0, 0, 7); g.fill(); g.stroke();
            g.fillStyle = '#2e8f4a'; g.beginPath(); g.arc(22, -8, 9, 0, 7); g.fill(); g.stroke();
            g.fillStyle = '#ffc21a'; g.fillRect(29, -9, 10, 5);
            g.fillStyle = '#a8886a'; g.beginPath(); g.moveTo(-6, -4); g.lineTo(8, -4); g.lineTo(0, -4 - 18 - flap); g.fill();
          }
          if (an.down) { g.fillStyle = '#ffd23a'; for (let k = 0; k < 5; k++) { const ang = k * 1.26 + an.t * 5; g.fillRect(Math.cos(ang) * 30 - 3, -40 + Math.sin(ang) * 20 - 3, 6, 6); } }
          g.restore();
        };
        for (const an of animals) if (an.kind === 'duck') drawAnimal(an);
        // animals walk *behind* the bushes' front edge
        for (const b of bushes) {
          for (const an of animals) if (an.kind !== 'duck' && Math.abs(an.y - (b.y * H + 10)) < 2) drawAnimal(an);
          bush(g, b.k * W, b.y * H + 18, 1.1);
        }
        if (shot) crosshair(g, shot.x, shot.y, shot.t);
      },
      summary: () => `Your bag: ${bag.deer} deer, ${bag.turkey} turkey${bag.turkey === 1 ? '' : 's'}, ${bag.duck} duck${bag.duck === 1 ? '' : 's'}.`,
    };
  },

  // ---------- Fishing: cast, wait for the bite, hook it, reel it in ----------
  fishing() {
    const FISH = [
      { name: 'Bluegill', col: '#3d8ef0', belly: '#ffb03a', min: 6, max: 10, pts: 15, fight: 0.8 },
      { name: 'Largemouth Bass', col: '#5a8a3a', belly: '#e0e8a0', min: 12, max: 22, pts: 30, fight: 1.2 },
      { name: 'Rainbow Trout', col: '#8aa8a0', belly: '#ff8fb0', min: 10, max: 18, pts: 25, fight: 1.0 },
      { name: 'Channel Catfish', col: '#6a6a7a', belly: '#d8d8e0', min: 14, max: 28, pts: 35, fight: 1.4 },
    ];
    let phase = 'ready', bob = null, wait = 0, biteT = 0, tension = 0, progress = 0, holding = false, fish = null, msg = 'Tap the water to cast!', showFish = 0, caught = [];
    return {
      over: () => caught.length >= 4,
      update(dt, a) {
        if (bob) bob.t += dt;
        if (phase === 'cast') { bob.k = Math.min(1, bob.k + dt * 2); if (bob.k >= 1) { phase = 'wait'; wait = rand(1.2, 3.5); msg = 'Wait for it...'; } }
        else if (phase === 'wait') { wait -= dt; if (wait <= 0) { phase = 'bite'; biteT = 1.3; msg = 'BITE! Tap now!'; a.sound(880, 0.1); fish = FISH[Math.floor(Math.random() * FISH.length)]; } }
        else if (phase === 'bite') { biteT -= dt; if (biteT <= 0) { phase = 'ready'; bob = null; msg = 'It got away! Tap to cast again.'; } }
        else if (phase === 'reel') {
          const pull = fish.fight * (0.8 + Math.sin(bob.t * 3) * 0.5);
          if (holding) { tension += dt * (0.55 + pull * 0.35); progress += dt * 0.32; }
          else { tension -= dt * 0.7; progress -= dt * 0.05 * pull; }
          tension = Math.max(0, tension); progress = Math.max(0, progress);
          if (tension >= 1) { phase = 'ready'; bob = null; holding = false; msg = 'Snap! The line broke. Tap to cast again.'; a.sound(140, 0.3); }
          else if (progress >= 1) {
            const size = Math.round(rand(fish.min, fish.max));
            caught.push({ ...fish, size }); showFish = 2.2; phase = 'ready'; bob = null; holding = false;
            a.hit(a.W / 2, a.H * 0.35, fish.pts + size, `${fish.name}! +${fish.pts + size}`);
            msg = 'Tap to cast again!';
          }
        }
        if (showFish > 0) showFish -= dt;
      },
      tap(x, y, a) {
        if (phase === 'ready') { if (y < a.H * 0.45 || y > a.H * 0.78) return; bob = { x, y, k: 0, t: 0 }; phase = 'cast'; msg = ''; a.sound(500, 0.12); }
        else if (phase === 'bite') { phase = 'reel'; tension = 0.2; progress = 0; holding = true; msg = 'Hold to reel. Let go when the line turns red!'; a.sound(660, 0.1); }
        else if (phase === 'reel') holding = true;
      },
      release() { holding = false; },
      draw(g, a, time) {
        const { W, H } = a;
        sky(g, W, H, '#7ac0f0', '#ffe8c0', 0.42);
        hills(g, W, H, H * 0.38, '#5a8a4a', 18, 2);
        for (let i = 0; i < 10; i++) pine(g, (i + 0.5) * W / 10, H * 0.43, 0.6);
        const wg = g.createLinearGradient(0, H * 0.42, 0, H * 0.85); wg.addColorStop(0, '#5ab0d0'); wg.addColorStop(1, '#2a6a9a');
        g.fillStyle = wg; g.fillRect(0, H * 0.42, W, H * 0.45);
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
        for (let i = 0; i < 12; i++) { const y = H * (0.47 + (i % 6) * 0.06), x = ((i * 97 + time * 20) % (W + 60)) - 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y); g.stroke(); }
        // dock + rod
        g.fillStyle = '#9a6a3a'; g.fillRect(0, H * 0.85, W, H * 0.15); g.fillStyle = '#7a4a24'; for (let x = 0; x < W; x += 40) g.fillRect(x, H * 0.85, 3, H * 0.15);
        const tipX = W * 0.5, tipY = H * 0.62;
        g.strokeStyle = '#3a2a1a'; g.lineWidth = 6; g.beginPath(); g.moveTo(W * 0.5, H * 0.98); g.lineTo(tipX, tipY + (phase === 'reel' ? Math.sin(time * 20) * 4 : 0)); g.stroke();
        g.fillStyle = '#5a5a6a'; g.beginPath(); g.arc(W * 0.5, H * 0.9, 12, 0, 7); g.fill();
        if (bob) {
          const bx = tipX + (bob.x - tipX) * bob.k, by = tipY + (bob.y - tipY) * bob.k - Math.sin(bob.k * Math.PI) * 120;
          const dip = phase === 'bite' ? 6 + Math.sin(time * 30) * 4 : phase === 'reel' ? 8 : Math.sin(time * 3) * 2;
          g.strokeStyle = phase === 'reel' ? (tension > 0.75 ? '#ff3a3a' : '#ffffff') : 'rgba(255,255,255,.8)'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(tipX, tipY); g.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) - 30, bx, by + dip); g.stroke();
          outlineCircle(g, bx, by + dip, 9, '#e8392b'); g.fillStyle = '#fff'; g.fillRect(bx - 9, by + dip - 2, 18, 4);
          if (phase === 'bite') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(bx, by + 10, 20 + (time * 60) % 20, 0, 7); g.stroke(); }
        }
        // reel meters
        if (phase === 'reel') {
          const bw = Math.min(300, W * 0.8), x0 = (W - bw) / 2;
          [['Line', tension, tension > 0.75 ? '#ff3a3a' : '#3dbb5c', H * 0.12], ['Reel', progress, '#ffd23a', H * 0.12 + 34]].forEach(([label, v, col, y]) => {
            g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0, y, bw, 20); g.fillStyle = col; g.fillRect(x0, y, bw * Math.min(1, v), 20);
            g.strokeStyle = '#1a1020'; g.lineWidth = 3; g.strokeRect(x0, y, bw, 20);
            g.font = `16px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(label, x0 + 6, y + 16);
          });
        }
        if (msg) { g.font = `22px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1a1020'; g.strokeText(msg, W / 2, H * 0.3); g.fillStyle = '#fff'; g.fillText(msg, W / 2, H * 0.3); }
        // show the fish you just caught
        if (showFish > 0 && caught.length) {
          const f = caught[caught.length - 1];
          g.save(); g.translate(W / 2, H * 0.5); g.rotate(Math.sin(time * 8) * 0.15);
          g.fillStyle = f.col; g.strokeStyle = '#1a1020'; g.lineWidth = 4;
          g.beginPath(); g.ellipse(0, 0, 70, 30, 0, 0, 7); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(-62, 0); g.lineTo(-100, -26); g.lineTo(-100, 26); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = f.belly; g.beginPath(); g.ellipse(6, 12, 50, 12, 0, 0, Math.PI); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(44, -8, 8, 0, 7); g.fill(); g.fillStyle = '#1a1020'; g.beginPath(); g.arc(46, -8, 4, 0, 7); g.fill();
          g.restore();
          g.font = `24px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1a1020'; const t = `${f.name}, ${f.size} inches!`; g.strokeText(t, W / 2, H * 0.62); g.fillStyle = '#ffd23a'; g.fillText(t, W / 2, H * 0.62);
        }
      },
      summary: () => caught.length ? `You caught ${caught.length} fish. Biggest: ${caught.reduce((b, f) => (f.size > b.size ? f : b)).name}, ${Math.max(...caught.map((f) => f.size))} inches!` : 'No fish this time. They were sneaky today!',
    };
  },
};
