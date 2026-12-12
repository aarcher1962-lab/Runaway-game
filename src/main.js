import { Runner } from './engine/runner.js';
import { Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { RunawayTheme, powerupIcon } from './games/runaway/theme.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('runaway.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('runaway.' + k, JSON.stringify(v)); } catch {} },
};

// wait briefly for the cartoon font so signs on buildings use it
try { await Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 2000))]); } catch {}

const theme = RunawayTheme;
const audio = new Audio();
const iconURL = {};
for (const k of Object.keys(theme.powerups)) iconURL[k] = powerupIcon(k, 96).image.toDataURL();

let lastHud = '';
const game = new Runner($('game'), theme, {
  audio,
  onHud({ score, gears, mult, powers, chasing }) {
    $('score').textContent = score.toLocaleString();
    $('gears').textContent = gears;
    $('mult').classList.toggle('hidden', mult < 2);
    $('chase').classList.toggle('hidden', !chasing);
    const sig = powers.map((p) => p.type + Math.round(p.frac * 40)).join();
    if (sig !== lastHud) {
      lastHud = sig;
      $('powers').innerHTML = powers.map((p) =>
        `<div class="pw"><img src="${iconURL[p.type]}" alt="${theme.powerups[p.type].label}"><div class="bar"><i style="width:${(p.frac * 100).toFixed(0)}%"></i></div></div>`).join('');
    }
  },
  onGameOver({ score, gears, distance }) {
    $('chase').classList.add('hidden');
    const best = store.get('best', 0);
    const isBest = score > best;
    if (isBest) store.set('best', score);
    store.set('bank', store.get('bank', 0) + gears);
    $('oScore').textContent = score.toLocaleString();
    $('oGears').textContent = gears;
    $('oDist').textContent = distance.toLocaleString() + ' m';
    $('oBest').textContent = Math.max(best, score).toLocaleString();
    $('newBest').classList.toggle('hidden', !isBest);
    show('over');
  },
});
window.game = game; // handy for debugging in the browser console

function show(screen) {
  for (const s of ['menu', 'pause', 'over']) $(s).classList.toggle('hidden', s !== screen);
  $('hud').classList.toggle('hidden', screen === 'menu');
  if (screen === 'menu') {
    $('best').textContent = store.get('best', 0).toLocaleString();
    $('bank').textContent = store.get('bank', 0).toLocaleString();
  }
}

function startRun() {
  audio.unlock();
  if (game.state === 'over' || game.state === 'menu') { game.reset(); }
  show(null);
  $('powers').innerHTML = ''; lastHud = '';
  game.state = 'menu';
  game.start();
}

function toMenu() {
  game.reset();
  game.state = 'menu';
  audio.stopMusic();
  show('menu');
}

new Input($('game'), (a) => {
  if (a === 'pause') { if (game.state === 'play') { game.pause(true); show('pause'); } else if (game.state === 'paused') { game.pause(false); show(null); } return; }
  if (a === 'tap' && (game.state === 'menu' || game.state === 'over')) { startRun(); return; }
  game.action(a);
});

$('playBtn').onclick = startRun;
$('menu').addEventListener('pointerup', (e) => { if (e.target === $('menu') || e.target.classList.contains('spacer')) startRun(); });
$('againBtn').onclick = startRun;
$('menuBtn').onclick = toMenu;
$('quitBtn').onclick = toMenu;
$('pauseBtn').onclick = () => { game.pause(true); show('pause'); };
$('resumeBtn').onclick = () => { audio.unlock(); game.pause(false); show(null); };

const speaker = (m) => `<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>${m ? '<path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' : '<path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>'}</svg>`;
$('muteBtn').innerHTML = speaker(audio.muted);
$('muteBtn').onclick = (e) => { e.stopPropagation(); audio.unlock(); $('muteBtn').innerHTML = speaker(audio.toggleMute()); };

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'play') { game.pause(true); show('pause'); }
});

show('menu');
$('loading').remove();
