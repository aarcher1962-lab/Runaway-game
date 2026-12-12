// Swipe + keyboard input. Emits 'left' | 'right' | 'up' | 'down' | 'tap'.
export class Input {
  constructor(target, onAction) {
    this.onAction = onAction;
    this.start = null;
    const SWIPE = 28; // px needed to count as a swipe

    target.addEventListener('pointerdown', (e) => {
      this.start = { x: e.clientX, y: e.clientY, fired: false };
    });
    target.addEventListener('pointermove', (e) => {
      const s = this.start;
      if (!s || s.fired) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
      s.fired = true; // fire as soon as the swipe is clear, like the real thing
      if (Math.abs(dx) > Math.abs(dy)) this.onAction(dx > 0 ? 'right' : 'left');
      else this.onAction(dy > 0 ? 'down' : 'up');
    });
    target.addEventListener('pointerup', () => {
      if (this.start && !this.start.fired) this.onAction('tap');
      this.start = null;
    });
    target.addEventListener('pointercancel', () => { this.start = null; });

    window.addEventListener('keydown', (e) => {
      const map = {
        ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
        ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down',
        KeyP: 'pause', Escape: 'pause', Enter: 'tap',
      };
      const a = map[e.code];
      if (a) { e.preventDefault(); if (!e.repeat) this.onAction(a); }
    });
  }
}
