import { CG } from './sdk.js';

const KEY = 'wobble_royale_save_v1';

const CHALLENGE_POOL = [
  { id: 'qualify', text: 'Qualify from {n} rounds', n: [3, 5, 8], reward: [120, 200, 320] },
  { id: 'final', text: 'Reach the Final {n} time(s)', n: [1, 2], reward: [180, 320] },
  { id: 'win', text: 'Win {n} show', n: [1], reward: [400] },
  { id: 'dive', text: 'Dive {n} times', n: [15, 30, 50], reward: [80, 140, 200] },
  { id: 'jump', text: 'Jump {n} times', n: [60, 120], reward: [80, 140] },
  { id: 'grab', text: 'Grab other Wobblers {n} times', n: [8, 15], reward: [100, 170] },
  { id: 'stars', text: 'Collect {n} stars', n: [15, 30], reward: [120, 200] },
  { id: 'shows', text: 'Play {n} shows', n: [2, 4], reward: [100, 180] },
  { id: 'bounce', text: 'Use {n} bounce pads', n: [10, 20], reward: [80, 140] },
  { id: 'top5', text: 'Finish a race in the top 5 ({n}x)', n: [1, 3], reward: [150, 300] },
];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function defaultData() {
  return {
    v: 1,
    coins: 150,
    crowns: 0,
    xp: 0,
    level: 1,
    owned: ['strawberry', 'blueberry', 'lime', 'tangerine'],
    skin: 'strawberry',
    stats: { shows: 0, wins: 0, rounds: 0, qualified: 0, finals: 0, dives: 0, jumps: 0, grabs: 0, stars: 0, streak: 0, bestStreak: 0 },
    settings: { music: 0.55, sfx: 0.85, sens: 1.0, quality: 'auto', invertY: false, shake: true },
    daily: null,
    login: { last: null, streak: 0, pending: false },
    spin: { day: null, used: 0 },
    firstPlay: true,
    seenTips: {},
    played: {}, // level id -> play sequence number (map rotation)
    playSeq: 0,
  };
}

export function xpForLevel(level) {
  return 90 + level * 45;
}

export class Save {
  constructor() {
    this.data = defaultData();
    this.listeners = [];
  }

  load() {
    try {
      const raw = CG.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const def = defaultData();
        this.data = Object.assign(def, parsed);
        this.data.stats = Object.assign(def.stats, parsed.stats || {});
        this.data.settings = Object.assign(def.settings, parsed.settings || {});
        this.data.login = Object.assign(def.login, parsed.login || {});
        this.data.spin = Object.assign(def.spin, parsed.spin || {});
      }
    } catch (e) {
      console.warn('save load failed', e);
    }
    this.ensureDaily();
    this.checkLogin();
  }

  persist() {
    try { CG.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
    this.listeners.forEach((fn) => fn(this.data));
  }

  onChange(fn) { this.listeners.push(fn); }

  ensureDaily() {
    const d = today();
    if (!this.data.daily || this.data.daily.day !== d) {
      const pool = CHALLENGE_POOL.slice();
      const picks = [];
      while (picks.length < 3 && pool.length) {
        const i = Math.floor(Math.random() * pool.length);
        const c = pool.splice(i, 1)[0];
        const k = Math.floor(Math.random() * c.n.length);
        picks.push({ id: c.id, text: c.text.replace('{n}', c.n[k]), goal: c.n[k], progress: 0, reward: c.reward[k], claimed: false });
      }
      this.data.daily = { day: d, challenges: picks };
      this.persist();
    }
  }

  checkLogin() {
    const d = today();
    const L = this.data.login;
    if (L.last !== d) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yd = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
      L.streak = L.last === yd ? Math.min(L.streak + 1, 7) : 1;
      L.last = d;
      L.pending = true;
      this.persist();
    }
  }

  loginReward() {
    const s = this.data.login.streak || 1;
    return 50 + (s - 1) * 30 + (s >= 7 ? 150 : 0);
  }

  claimLogin(mult = 1) {
    if (!this.data.login.pending) return 0;
    const r = this.loginReward() * mult;
    this.data.login.pending = false;
    this.data.coins += r;
    this.persist();
    return r;
  }

  spinAvailable() {
    const d = today();
    if (this.data.spin.day !== d) { this.data.spin.day = d; this.data.spin.used = 0; }
    return this.data.spin.used < 1;
  }

  useSpin() {
    const d = today();
    if (this.data.spin.day !== d) { this.data.spin.day = d; this.data.spin.used = 0; }
    this.data.spin.used++;
    this.persist();
  }

  track(id, amount = 1) {
    const st = this.data.stats;
    const map = { dive: 'dives', jump: 'jumps', grab: 'grabs', stars: 'stars' };
    if (map[id]) st[map[id]] += amount;
    const daily = this.data.daily;
    if (daily) {
      for (const c of daily.challenges) {
        if (c.id === id && !c.claimed && c.progress < c.goal) {
          c.progress = Math.min(c.goal, c.progress + amount);
        }
      }
    }
    // save lazily (batched) to avoid hammering storage
    this._dirty = true;
  }

  // remember when a map was last played so the rotation can avoid repeats (saved with the next batch)
  markPlayed(id) {
    const d = this.data;
    if (!d.played || typeof d.played !== 'object') d.played = {};
    d.playSeq = (d.playSeq || 0) + 1;
    d.played[id] = d.playSeq;
    this._dirty = true;
  }

  flush() {
    if (this._dirty) { this._dirty = false; this.persist(); }
  }

  claimChallenge(i) {
    const c = this.data.daily.challenges[i];
    if (!c || c.claimed || c.progress < c.goal) return 0;
    c.claimed = true;
    this.data.coins += c.reward;
    this.addXP(Math.round(c.reward * 0.5));
    this.persist();
    return c.reward;
  }

  addXP(xp) {
    const levelsGained = [];
    this.data.xp += xp;
    while (this.data.xp >= xpForLevel(this.data.level)) {
      this.data.xp -= xpForLevel(this.data.level);
      this.data.level++;
      levelsGained.push(this.data.level);
    }
    return levelsGained;
  }

  owns(id) { return this.data.owned.includes(id); }
  unlock(id) {
    if (!this.owns(id)) { this.data.owned.push(id); this.persist(); return true; }
    return false;
  }
  setSkin(id) { this.data.skin = id; this.persist(); }
}
