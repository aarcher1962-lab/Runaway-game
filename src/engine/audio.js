// Tiny synthesized sound effects + a looping chiptune-style beat.
// No audio files needed; everything is generated with Web Audio.
const DEFAULT_SONG = {
  bpm: 150,
  bass: [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 49, 0, 73.4, 0, 65.4, 0],
  lead: [440, 0, 523, 587, 0, 659, 0, 587, 523, 0, 440, 0, 392, 440, 0, 0,
         440, 0, 523, 587, 0, 784, 0, 659, 587, 0, 523, 0, 587, 659, 0, 0],
};

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try { this.muted = localStorage.getItem('runaway.muted') === '1'; } catch {}
    this.musicOn = false;
    this.step = 0;
    this.nextTime = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.32;
    this.musicGain.connect(this.master);
    const len = this.ctx.sampleRate * 0.2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => this.schedule(), 50);
  }

  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('runaway.muted', this.muted ? '1' : '0'); } catch {}
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'square', vol = 0.2, slideTo = null, when = 0, dest = null) {
    if (!this.ctx) return;
    const t = (when || this.ctx.currentTime);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  hiss(dur, vol = 0.15, when = 0, hp = 4000, dest = null) {
    if (!this.ctx) return;
    const t = when || this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.master);
    s.start(t); s.stop(t + dur);
  }

  // --- effects
  gear(combo = 0) { const f = 880 * Math.pow(1.03, Math.min(combo, 12)); this.tone(f, 0.08, 'square', 0.08); this.tone(f * 1.5, 0.1, 'square', 0.06, null, this.ctx && this.ctx.currentTime + 0.05); }
  jump() { this.tone(300, 0.18, 'square', 0.1, 700); }
  superJump() { this.tone(250, 0.35, 'square', 0.12, 1200); }
  slide() { this.hiss(0.25, 0.12, 0, 1500); }
  lane() { this.hiss(0.08, 0.06, 0, 5000); }
  stumble() { this.tone(200, 0.25, 'sawtooth', 0.15, 90); }
  crash() { this.tone(160, 0.6, 'sawtooth', 0.25, 40); this.hiss(0.5, 0.3, 0, 300); }
  powerup() { if (!this.ctx) return; const t = this.ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, 'square', 0.1, null, t + i * 0.07)); }
  shieldBreak() { this.tone(900, 0.3, 'triangle', 0.2, 200); this.hiss(0.3, 0.2); }

  startMusic() { this.musicOn = true; if (this.ctx) this.nextTime = this.ctx.currentTime + 0.05; this.step = 0; }
  stopMusic() { this.musicOn = false; }

  // A game can bring its own tune: { bpm, bass: [16 notes], lead: [any length], leadWave, leadEvery }
  setSong(song) { this.song = song; }

  // 16th-note sequencer
  schedule() {
    if (!this.ctx || !this.musicOn) return;
    const song = this.song || DEFAULT_SONG;
    const spb = 60 / song.bpm / 4;
    const { bass, lead } = song;
    while (this.nextTime < this.ctx.currentTime + 0.15) {
      const s = this.step, t = this.nextTime, m = this.musicGain;
      const b = bass[s % bass.length];
      if (b) this.tone(b * 2, spb * 1.8, song.bassWave || 'triangle', 0.35, null, t, m);
      if (s % 4 === 0) this.tone(120, 0.12, 'sine', 0.5, 40, t, m);            // kick
      if (s % 8 === 4) this.hiss(0.12, 0.25, t, 1800, m);                        // snare
      if (s % 2 === 1) this.hiss(0.03, 0.08, t, 8000, m);                        // hat
      const l = lead[s % lead.length];
      const every = song.leadEvery ?? 2;   // play the melody every Nth pass (1 = always)
      if (l && (Math.floor(s / lead.length) % every === every - 1)) this.tone(l, spb * (song.leadLen || 1.5), song.leadWave || 'square', song.leadVol || 0.07, null, t, m);
      this.step++;
      this.nextTime += spb;
    }
  }
}
