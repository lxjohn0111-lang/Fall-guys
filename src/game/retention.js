// Session hooks that reward playing a little longer: playtime gifts (with a legendary skin at 10 minutes),
// adaptive bot difficulty so new players get early wins, and the idle check used by auto-continue.
import { G } from '../core/globals.js';
import { SKIN_MAP } from '../char/skins.js';
import { clamp } from '../core/utils.js';

// Minutes of play in this visit -> reward. The 10-minute gift is the headline one.
export const GIFTS = [
  { min: 1, coins: 30 },
  { min: 3, coins: 50 },
  { min: 5, coins: 80 },
  { min: 7, coins: 100 },
  { min: 10, skin: 'aurora', coins: 250 },
  { min: 14, coins: 150 },
  { min: 18, coins: 200 },
  { min: 25, coins: 300 },
  { min: 35, coins: 400 },
  { min: 50, coins: 600 },
];
export const GIFT_SKIN = 'aurora';

export class Retention {
  constructor() {
    this.playT = 0; // seconds actively played this visit
    this.next = 0; // index of the next gift
    this.lastInput = performance.now();
    this._chipSec = -1;
    const mark = () => { this.lastInput = performance.now(); };
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) => window.addEventListener(ev, mark, { passive: true }));
  }

  // True when the player touched the controls recently (auto-continue never loops an idle tab).
  get active() { return performance.now() - this.lastInput < 75000; }

  get nextGift() { return GIFTS[this.next] || null; }
  get secondsToNext() { const g = this.nextGift; return g ? Math.max(0, g.min * 60 - this.playT) : 0; }

  // Called every frame with real (unscaled) dt; counts only time spent in the game, not ads, pauses or hidden tabs.
  update(dt, counting) {
    if (G.input && (G.input.move.x || G.input.move.y)) this.lastInput = performance.now();
    if (!counting) return;
    this.playT += dt;
    const g = this.nextGift;
    if (g && this.playT >= g.min * 60) { this.next++; this.grant(g); }
    const s = Math.ceil(this.secondsToNext);
    if (s !== this._chipSec) { this._chipSec = s; G.ui.giftChip(this.nextGift, s); }
  }

  grant(g) {
    const save = G.save;
    let skinNew = false;
    if (g.skin && SKIN_MAP[g.skin]) skinNew = save.unlock(g.skin);
    const coins = g.coins * (g.skin && !skinNew ? 2 : 1); // already own the skin: double coins instead
    save.data.coins += coins;
    save.persist();
    G.audio.play(skinNew ? 'crown' : 'coin');
    G.ui.giftGranted({ coins, skin: skinNew ? g.skin : null, minutes: g.min });
    if (G.ui.refreshLobby) G.ui.refreshLobby();
  }
}

// ---------- adaptive difficulty ----------
// save.data.diff scales every bot's skill. New players start easy so their first shows end in a final or a win.
export function botDifficulty() {
  const d = G.save.data;
  if (typeof d.diff !== 'number') d.diff = 0.62;
  // the very first shows are gentler still
  const shows = d.stats.shows || 0;
  return d.diff * (shows <= 1 ? 0.85 : shows <= 3 ? 0.93 : 1);
}

export function updateDifficulty(R, roundReached) {
  const d = G.save.data;
  if (typeof d.diff !== 'number') d.diff = 0.62;
  let k = 0;
  if (R.won) k = 0.07;
  else if (R.reachedFinal) k = 0.025;
  else if (roundReached <= 1) k = -0.07;
  else if (roundReached === 2) k = -0.035;
  d.diff = clamp(d.diff + k, 0.48, 1.12);
}
