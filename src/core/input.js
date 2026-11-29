// Unified input: keyboard + mouse (pointer lock) + gamepad + touch
import { G } from './globals.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered this frame
    this.move = { x: 0, y: 0 }; // x: right, y: forward
    this.look = { x: 0, y: 0 }; // accumulated camera deltas
    this.jump = false; this.jumpPressed = false;
    this.dive = false; this.divePressed = false;
    this.grab = false;
    this.emotePressed = false;
    this.anyPressed = false;
    this.mouseDown = false;
    this.locked = false;
    this.enabled = true;
    this.touch = { active: false, stickId: null, lookId: null, sx: 0, sy: 0, cx: 0, cy: 0, lx: 0, ly: 0, jump: false, dive: false, grab: false };
    this._touchJumpEdge = false; this._touchDiveEdge = false;
    this._padPrev = {};
    this.usingTouch = false;
    this.usingPad = false;

    window.addEventListener('keydown', (e) => {
      const k = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      this.anyPressed = true;
      this.usingTouch = false;
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });

    canvas.addEventListener('mousedown', (e) => {
      this.anyPressed = true;
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.pressed.add('Mouse2');
      if (this.wantLock && !this.locked && !G.isMobile) {
        try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* ignore */ }
      }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseDown = false; });
    window.addEventListener('mousemove', (e) => {
      if (this.locked) {
        this.look.x += e.movementX;
        this.look.y += e.movementY;
      } else if (this.mouseDown && this.wantLock) {
        this.look.x += e.movementX;
        this.look.y += e.movementY;
      }
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
    });
    window.addEventListener('wheel', (e) => { this.wheel = (this.wheel || 0) + Math.sign(e.deltaY); }, { passive: true });

    this.wantLock = false;
    this._setupTouch();
  }

  setPointerLockWanted(v) {
    this.wantLock = v;
    if (!v && this.locked) { try { document.exitPointerLock(); } catch (e) { /* ignore */ } }
  }

  _setupTouch() {
    const el = this.canvas;
    const opts = { passive: false };
    el.addEventListener('touchstart', (e) => {
      this.usingTouch = true;
      if (!G.isMobile) { G.isMobile = true; document.body.classList.add('mobile'); }
      this.anyPressed = true;
      for (const t of e.changedTouches) {
        const half = window.innerWidth * 0.45;
        if (t.clientX < half && this.touch.stickId === null) {
          this.touch.stickId = t.identifier;
          this.touch.sx = t.clientX; this.touch.sy = t.clientY;
          this.touch.cx = t.clientX; this.touch.cy = t.clientY;
        } else if (this.touch.lookId === null) {
          this.touch.lookId = t.identifier;
          this.touch.lx = t.clientX; this.touch.ly = t.clientY;
        }
      }
      e.preventDefault();
    }, opts);
    el.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touch.stickId) {
          this.touch.cx = t.clientX; this.touch.cy = t.clientY;
        } else if (t.identifier === this.touch.lookId) {
          this.look.x += (t.clientX - this.touch.lx) * 1.6;
          this.look.y += (t.clientY - this.touch.ly) * 1.6;
          this.touch.lx = t.clientX; this.touch.ly = t.clientY;
        }
      }
      e.preventDefault();
    }, opts);
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touch.stickId) this.touch.stickId = null;
        if (t.identifier === this.touch.lookId) this.touch.lookId = null;
      }
    };
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
  }

  // Called by on-screen touch buttons
  touchButton(name, down) {
    this.usingTouch = true;
    if (name === 'jump') { if (down && !this.touch.jump) this._touchJumpEdge = true; this.touch.jump = down; }
    if (name === 'dive') { if (down && !this.touch.dive) this._touchDiveEdge = true; this.touch.dive = down; }
    if (name === 'grab') this.touch.grab = down;
  }

  getStickVisual() {
    if (this.touch.stickId === null) return null;
    return { sx: this.touch.sx, sy: this.touch.sy, cx: this.touch.cx, cy: this.touch.cy };
  }

  update() {
    const k = this.keys;
    let mx = 0, my = 0;
    if (k.has('KeyW') || k.has('ArrowUp') || k.has('KeyZ')) my += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) my -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft') || k.has('KeyQ')) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;

    // touch stick
    if (this.touch.stickId !== null) {
      const dx = this.touch.cx - this.touch.sx;
      const dy = this.touch.cy - this.touch.sy;
      const R = 55;
      const len = Math.hypot(dx, dy);
      if (len > 6) {
        const s = Math.min(1, len / R) / len;
        mx += dx * s; my -= dy * s;
      }
    }

    let jump = k.has('Space') || this.touch.jump;
    let dive = k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyC') || this.touch.dive || k.has('Mouse2');
    let grab = k.has('KeyE') || k.has('KeyF') || this.touch.grab || (this.locked && this.mouseDown);
    let jumpEdge = this.pressed.has('Space') || this._touchJumpEdge;
    let diveEdge = this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight') || this.pressed.has('KeyC') || this.pressed.has('Mouse2') || this._touchDiveEdge;
    let emote = this.pressed.has('KeyR') || this.pressed.has('Digit1');

    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
      const ax = dz(p.axes[0] || 0), ay = dz(p.axes[1] || 0);
      const rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
      if (ax || ay) { mx += ax; my -= ay; this.usingPad = true; }
      this.look.x += rx * 14; this.look.y += ry * 10;
      const b = (i) => p.buttons[i] && p.buttons[i].pressed;
      const prev = this._padPrev;
      if (b(0)) { jump = true; if (!prev[0]) { jumpEdge = true; this.anyPressed = true; } }
      if (b(2) || b(1)) { dive = true; if (!prev[2] && !prev[1]) diveEdge = true; }
      if (b(7) || b(5)) grab = true;
      if (b(3) && !prev[3]) emote = true;
      for (let i = 0; i < p.buttons.length; i++) prev[i] = b(i);
      break;
    }

    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    this.move.x = mx; this.move.y = my;
    this.jump = jump; this.jumpPressed = jumpEdge;
    this.dive = dive; this.divePressed = diveEdge;
    this.grab = grab;
    this.emotePressed = emote;
    this._touchJumpEdge = false; this._touchDiveEdge = false;
  }

  consumeLook() {
    const l = { x: this.look.x, y: this.look.y };
    this.look.x = 0; this.look.y = 0;
    return l;
  }

  wasPressed(code) { return this.pressed.has(code); }

  endFrame() {
    this.pressed.clear();
    this.anyPressed = false;
    this.wheel = 0;
  }
}
