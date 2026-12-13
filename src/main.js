import { Runner } from './engine/runner.js';
import { Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { Progress, UPGRADE_COSTS } from './engine/progress.js';

const $ = (id) => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

import { setupSaving } from './save.js';

// Starts one game of the arcade. Each game folder calls this with its own theme.
export async function startGame(theme, cfg = {}) {
// wait briefly for the cartoon font so signs on buildings use it
try { await Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 2000))]); } catch {}

const audio = new Audio();
if (theme.music) audio.setSong(theme.music);
const progress = new Progress(theme, cfg.storageKey);
const iconURL = {};
for (const k of Object.keys(theme.powerups)) iconURL[k] = theme.powerupIcon(k, 96).image.toDataURL();

let lastHud = '';
let lastCheck = 0;
let zoneTimer = 0;
let inChallenge = false;

const game = new Runner($('game'), theme, {
  audio,
  character: progress.d.selected,
  onHud({ score, gears, mult, powers, chasing }) {
    $('score').textContent = score.toLocaleString();
    $('gears').textContent = gears;
    $('mult').textContent = 'x' + mult * progress.mult;
    $('mult').classList.toggle('hot', mult > 1);
    $('chase').classList.toggle('hidden', !chasing);
    const sig = powers.map((p) => p.type + Math.round(p.frac * 40)).join();
    if (sig !== lastHud) {
      lastHud = sig;
      $('powers').innerHTML = powers.map((p) =>
        `<div class="pw"><img src="${iconURL[p.type]}" alt="${theme.powerups[p.type].label}"><div class="bar"><i style="width:${(p.frac * 100).toFixed(0)}%"></i></div></div>`).join('');
    }
    // check missions a few times a second
    const now = performance.now();
    if (now - lastCheck > 250) {
      lastCheck = now;
      for (const m of progress.check(runData())) { toast('Mission complete!', progress.text(m)); audio.powerup(); }
    }
  },
  async onZone(zone, count) {
    if (theme.challenge) {          // Indiana Finn: stop the run for a challenge
      inChallenge = true;
      game.pause(true);
      $('hud').classList.add('hidden');
      const r = await theme.challenge(count, { audio });
      game.gears += r.coins;
      game.score += r.points * progress.mult;
      game.stats.challenges = (game.stats.challenges || 0) + 1;
      game.invulnT = 1.5;
      $('hud').classList.remove('hidden');
      inChallenge = false;
      game.pause(false);
      toast(r.title + ' done!', `+${r.coins} ${(theme.currency || 'gears').toLowerCase()}`);
    }
    const b = $('zoneBanner');
    b.querySelector('span').textContent = zone.name;
    b.classList.remove('hidden');
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(zoneTimer); zoneTimer = setTimeout(() => b.classList.add('hidden'), 3300);
  },
  onGameOver({ score, gears, distance }) {
    $('chase').classList.add('hidden');
    const { isBest, levelUp } = progress.endRun(runData());
    $('oScore').textContent = score.toLocaleString();
    $('oGears').textContent = gears;
    $('oDist').textContent = distance.toLocaleString() + ' m';
    $('oBest').textContent = progress.d.best.toLocaleString();
    $('newBest').classList.toggle('hidden', !isBest);
    $('levelUp').classList.toggle('hidden', !levelUp);
    show('over');
  },
});
window.game = game;          // handy for debugging in the browser console
window.progress = progress;

function runData() {
  return {
    score: Math.floor(game.score), gears: game.gears, dist: Math.floor(game.D),
    jumps: game.stats.jumps, slides: game.stats.slides, powerups: game.stats.powerups,
    roof: Math.floor(game.stats.roof), zones: game.stats.zones,
  };
}
function applyProgress() {
  game.baseMult = progress.mult;
  game.upgrades = { ...progress.d.upgrades };
  if (game.charId !== progress.d.selected) game.setCharacter(progress.d.selected);
}
const durFor = (k) => theme.powerups[k].dur + progress.upgradeLevel(k) * (theme.powerups[k].step || 0);

function toast(title, text) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<b>${esc(title)}</b>${esc(text)}`;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 2700);
}

function renderMissions() {
  const html = progress.d.missions.map((m) => {
    const f = progress.frac(m);
    const bar = !m.done && f > 0 ? `<div class="mbar"><b style="width:${(f * 100).toFixed(0)}%"></b></div>` : '';
    return `<li class="${m.done ? 'done' : ''}"><i>${m.done ? '✓' : ''}</i><em>${esc(progress.text(m))}</em>${bar}</li>`;
  }).join('');
  $$('.mlist').forEach((ul) => (ul.innerHTML = html));
  $$('.multv').forEach((s) => (s.textContent = progress.mult));
  $$('.bankv').forEach((s) => (s.textContent = progress.d.bank.toLocaleString()));
  $('best').textContent = progress.d.best.toLocaleString();
}

// ---------- shop ----------
let shopTab = 'up';
const CHAR_COLORS = Object.fromEntries(theme.characters.map((c) => [c.id, c.color || '#888']));
function renderShop() {
  const bank = progress.d.bank;
  let html;
  if (shopTab === 'up') {
    html = Object.entries(theme.powerups).map(([k, p]) => {
      const lvl = progress.upgradeLevel(k), cost = progress.upgradeCost(k);
      const pips = UPGRADE_COSTS.map((_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      const btn = cost === null ? '<button class="buy" disabled>Max</button>'
        : `<button class="buy" data-up="${k}" ${bank < cost ? 'disabled' : ''}>${cost.toLocaleString()}</button>`;
      return `<div class="item"><img src="${iconURL[k]}" alt=""><div><h3>${esc(p.label)}</h3><p>Lasts ${durFor(k)} seconds</p><div class="pips">${pips}</div></div>${btn}</div>`;
    }).join('');
  } else {
    html = theme.characters.map((c) => {
      const owned = progress.owns(c.id), sel = progress.d.selected === c.id;
      const btn = sel ? '<button class="buy sel" disabled>Running</button>'
        : owned ? `<button class="buy sel" data-sel="${c.id}">Choose</button>`
        : `<button class="buy" data-char="${c.id}" ${bank < c.cost ? 'disabled' : ''}>${c.cost.toLocaleString()}</button>`;
      return `<div class="item"><div class="swatch" style="background:${CHAR_COLORS[c.id] || '#888'}">${esc(c.name[0])}</div><div><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p></div>${btn}</div>`;
    }).join('');
  }
  $('shopList').innerHTML = html;
  $$('.bankv').forEach((s) => (s.textContent = progress.d.bank.toLocaleString()));
  $$('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === shopTab));
}
$('shopList').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  audio.unlock();
  if (b.dataset.up && progress.buyUpgrade(b.dataset.up)) audio.powerup();
  if (b.dataset.char) { const c = theme.characters.find((x) => x.id === b.dataset.char); if (progress.buyCharacter(c)) audio.powerup(); }
  if (b.dataset.sel) progress.select(b.dataset.sel);
  applyProgress();
  renderShop();
});
$$('.tab').forEach((t) => (t.onclick = () => { shopTab = t.dataset.tab; renderShop(); }));

// ---------- screens ----------
function show(screen) {
  for (const s of ['menu', 'pause', 'over', 'shop', 'saveHelp']) $(s).classList.toggle('hidden', s !== screen);
  $('hud').classList.toggle('hidden', screen === 'menu' || screen === 'shop');
  renderMissions();
  if (screen === 'shop') renderShop();
}

function startRun() {
  audio.unlock();
  applyProgress();
  game.reset();
  show(null);
  $('powers').innerHTML = ''; lastHud = ''; $('toasts').innerHTML = '';
  $('zoneBanner').classList.add('hidden');
  game.state = 'menu';
  game.start();
}

function toMenu() {
  applyProgress();
  game.reset();
  game.state = 'menu';
  audio.stopMusic();
  show('menu');
}

new Input($('game'), (a) => {
  if (a === 'pause') { if (game.state === 'play') { game.pause(true); show('pause'); } else if (game.state === 'paused') { game.pause(false); show(null); } return; }
  if (a === 'tap' && (game.state === 'menu' || game.state === 'over') && $('shop').classList.contains('hidden')) { startRun(); return; }
  game.action(a);
});

$('playBtn').onclick = startRun;
$('menu').addEventListener('pointerup', (e) => { if (e.target === $('menu') || e.target.classList.contains('spacer')) startRun(); });
$('shopBtn').onclick = () => { audio.unlock(); show('shop'); };
$('shopBack').onclick = () => show('menu');
$('againBtn').onclick = startRun;
$('menuBtn').onclick = toMenu;
$('quitBtn').onclick = toMenu;
$('pauseBtn').onclick = () => { game.pause(true); show('pause'); };
$('resumeBtn').onclick = () => { audio.unlock(); game.pause(false); show(null); };

const speaker = (m) => `<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>${m ? '<path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' : '<path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>'}</svg>`;
$('muteBtn').innerHTML = speaker(audio.muted);
$('muteBtn').onclick = (e) => { e.stopPropagation(); audio.unlock(); $('muteBtn').innerHTML = speaker(audio.toggleMute()); };

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'play' && !inChallenge) { game.pause(true); show('pause'); }
});

setupSaving({ title: cfg.title || theme.title });
const splash = document.getElementById('splash');
if (splash) splash.addEventListener('click', () => { audio.unlock(); splash.remove(); });
// shrink a long title so it fits on narrow phones
const fitTitle = () => { const h = document.querySelector('h1'); if (!h) return; h.style.fontSize = ''; let fs = parseFloat(getComputedStyle(h).fontSize); while (h.getBoundingClientRect().width > window.innerWidth * 0.76 && fs > 26) { fs -= 2; h.style.fontSize = fs + 'px'; } };
fitTitle(); window.addEventListener('resize', fitTitle);
applyProgress();
show('menu');
$('loading').remove();
}
