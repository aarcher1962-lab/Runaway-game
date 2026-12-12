// Saved player progress: gears in the bank, missions and score multiplier,
// power-up upgrades and unlocked runners. Stored in this browser only.
import { mulberry } from './toon.js';

const KEY = 'runaway.progress.v1';
export const UPGRADE_COSTS = [150, 400, 900, 1800, 3500];

const r50 = (n) => Math.round(n / 50) * 50;
// {c} = the game's collectible (gears, eggs, notes...), {roof} = what you run on top of
const MISSION_TYPES = {
  gears:    { make: (L) => 30 + 15 * L,           text: (n, z, w) => `Collect ${n} ${w.c} in one run`,   val: (r) => r.gears },
  dist:     { make: (L) => r50(500 + 250 * L),    text: (n) => `Run ${n} m in one run`,           val: (r) => r.dist },
  score:    { make: (L) => r50(1500 + 1200 * L) * 2, text: (n) => `Score ${n.toLocaleString()} in one run`, val: (r) => r.score },
  jumps:    { make: (L) => 12 + 4 * L,            text: (n) => `Jump ${n} times in one run`,      val: (r) => r.jumps },
  slides:   { make: (L) => 8 + 3 * L,             text: (n) => `Slide ${n} times in one run`,     val: (r) => r.slides },
  powerups: { make: (L) => 2 + Math.floor(L / 2), text: (n) => `Grab ${n} power-ups in one run`,  val: (r) => r.powerups },
  roof:     { make: (L) => r50(50 + 30 * L) || 50, text: (n, z, w) => `Run ${n} m on ${w.roof} in one run`, val: (r) => r.roof },
  zone:     { make: (L) => Math.min(4, 1 + Math.floor(L / 2)), text: (n, zones) => `Reach the ${zones[n].name}`, val: (r) => r.zones },
  total:    { make: (L) => 150 + 100 * L,         text: (n, z, w) => `Collect ${n} ${w.c} in total`,     val: (r, m) => (m.total || 0) + r.gears, cumulative: true },
};

export class Progress {
  constructor(theme, key = KEY) {
    this.theme = theme;
    this.key = key;
    let d = null;
    try { d = JSON.parse(localStorage.getItem(key)); } catch {}
    // carry over scores saved by the first version of the game
    const old = (k, def) => { if (key !== KEY) return def; try { const v = localStorage.getItem('runaway.' + k); return v === null ? def : JSON.parse(v); } catch { return def; } };
    this.d = Object.assign({ best: old('best', 0), bank: old('bank', 0), level: 1, missions: null, upgrades: {}, owned: [theme.characters[0].id], selected: theme.characters[0].id }, d || {});
    if (!this.d.missions) this.d.missions = this.makeSet(this.d.level);
    this.save();
  }
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch {} }

  get mult() { return this.d.level; }

  makeSet(level) {
    const rng = mulberry(level * 7919 + 13);
    const L = level - 1;
    const types = Object.keys(MISSION_TYPES).sort(() => rng() - 0.5).slice(0, 3);
    const ease = this.theme.missionEase || 1;   // < 1 makes targets smaller for little ones
    return types.map((type) => {
      let n = MISSION_TYPES[type].make(L);
      if (type !== 'zone') n = Math.max(1, Math.round(n * ease / (n >= 100 ? 10 : 1)) * (n >= 100 ? 10 : 1));
      return { type, n, done: false, total: 0 };
    });
  }

  text(m) {
    const w = { c: (this.theme.currency || 'Gears').toLowerCase(), roof: this.theme.roofName || 'train roofs' };
    return MISSION_TYPES[m.type].text(m.n, this.theme.zones, w);
  }
  // how far along a mission is, 0..1, given the current run
  frac(m, run) {
    if (m.done) return 1;
    const v = run ? MISSION_TYPES[m.type].val(run, m) : (MISSION_TYPES[m.type].cumulative ? m.total || 0 : 0);
    return Math.min(1, v / m.n);
  }

  // Called during and after a run. Returns missions completed just now.
  check(run) {
    const newly = [];
    for (const m of this.d.missions) {
      if (m.done) continue;
      if (MISSION_TYPES[m.type].val(run, m) >= m.n) { m.done = true; newly.push(m); }
    }
    if (newly.length) this.save();
    return newly;
  }

  // At the end of a run: bank gears, record best, advance the mission set.
  endRun(run) {
    this.check(run);
    for (const m of this.d.missions) if (MISSION_TYPES[m.type].cumulative && !m.done) m.total = (m.total || 0) + run.gears;
    this.d.bank += run.gears;
    const isBest = run.score > this.d.best;
    if (isBest) this.d.best = run.score;
    let levelUp = false;
    if (this.d.missions.every((m) => m.done)) {
      this.d.level += 1; levelUp = true;
      this.d.missions = this.makeSet(this.d.level);
    }
    this.save();
    return { isBest, levelUp };
  }

  upgradeLevel(k) { return this.d.upgrades[k] || 0; }
  upgradeCost(k) { return UPGRADE_COSTS[this.upgradeLevel(k)] ?? null; }
  buyUpgrade(k) {
    const c = this.upgradeCost(k);
    if (c === null || this.d.bank < c) return false;
    this.d.bank -= c; this.d.upgrades[k] = this.upgradeLevel(k) + 1; this.save(); return true;
  }
  owns(id) { return this.d.owned.includes(id); }
  buyCharacter(ch) {
    if (this.owns(ch.id) || this.d.bank < ch.cost) return false;
    this.d.bank -= ch.cost; this.d.owned.push(ch.id); this.d.selected = ch.id; this.save(); return true;
  }
  select(id) { if (this.owns(id)) { this.d.selected = id; this.save(); } }
}
