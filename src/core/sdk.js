// CrazyGames SDK v3 wrapper with safe fallbacks (works locally / off-platform too)
const state = {
  sdk: null,
  ready: false,
  env: 'disabled',
  gameplay: false,
  loading: false,
  adPlaying: false,
  lastMidgame: 0,
  settingsListeners: [],
};

function sdk() {
  return state.sdk;
}

export const CG = {
  get ready() { return state.ready; },
  get env() { return state.env; },
  get adPlaying() { return state.adPlaying; },

  async init() {
    try {
      const w = window;
      if (w.CrazyGames && w.CrazyGames.SDK) {
        await w.CrazyGames.SDK.init();
        state.sdk = w.CrazyGames.SDK;
        state.env = state.sdk.environment || 'crazygames';
        state.ready = state.env !== 'disabled';
        try {
          state.sdk.game.addSettingsChangeListener((s) => {
            state.settingsListeners.forEach((fn) => fn(s));
          });
        } catch (e) { /* ignore */ }
      }
    } catch (e) {
      console.warn('[CG] SDK init failed, running standalone', e);
      state.sdk = null;
      state.ready = false;
    }
    return state.ready;
  },

  get settings() {
    try {
      return (state.ready && sdk().game.settings) || { muteAudio: false, disableChat: false };
    } catch (e) {
      return { muteAudio: false, disableChat: false };
    }
  },

  onSettingsChange(fn) { state.settingsListeners.push(fn); },

  loadingStart() {
    if (state.loading) return;
    state.loading = true;
    try { state.ready && sdk().game.loadingStart(); } catch (e) { /* ignore */ }
  },
  loadingStop() {
    if (!state.loading) return;
    state.loading = false;
    try { state.ready && sdk().game.loadingStop(); } catch (e) { /* ignore */ }
  },
  gameplayStart() {
    if (state.gameplay) return;
    state.gameplay = true;
    try { state.ready && sdk().game.gameplayStart(); } catch (e) { /* ignore */ }
  },
  gameplayStop() {
    if (!state.gameplay) return;
    state.gameplay = false;
    try { state.ready && sdk().game.gameplayStop(); } catch (e) { /* ignore */ }
  },
  happytime() {
    try { state.ready && sdk().game.happytime(); } catch (e) { /* ignore */ }
  },

  // Returns a promise that resolves when the ad flow is done (never rejects)
  _ad(type, hooks = {}) {
    return new Promise((resolve) => {
      if (!state.ready) { resolve(type === 'rewarded' ? 'unavailable' : 'skipped'); return; }
      let done = false;
      const finish = (result) => {
        if (done) return;
        done = true;
        state.adPlaying = false;
        hooks.onEnd && hooks.onEnd();
        resolve(result);
      };
      try {
        sdk().ad.requestAd(type, {
          adStarted: () => { state.adPlaying = true; hooks.onStart && hooks.onStart(); },
          adFinished: () => finish('finished'),
          adError: (err) => { console.warn('[CG] ad error', err); finish('error'); },
        });
      } catch (e) {
        finish('error');
      }
      // safety net so the game never gets stuck
      setTimeout(() => { if (!state.adPlaying) finish('timeout'); }, 12000);
    });
  },

  async midgameAd(hooks) {
    const now = performance.now();
    if (now - state.lastMidgame < 120000 && state.lastMidgame !== 0) return 'skipped';
    state.lastMidgame = now;
    return this._ad('midgame', hooks);
  },

  async rewardedAd(hooks) {
    const r = await this._ad('rewarded', hooks);
    // Off-platform: grant reward so the feature is testable
    if (r === 'unavailable') return true;
    return r === 'finished';
  },

  // Persistent data. On CrazyGames progress lives ONLY in the SDK data module (guest + logged-in users,
  // synced by CrazyGames). localStorage is used only when the game runs off-platform.
  get usesDataModule() {
    try { return !!(state.ready && sdk().data && typeof sdk().data.getItem === 'function'); } catch (e) { return false; }
  },
  getItem(key) {
    if (this.usesDataModule) {
      try { const v = sdk().data.getItem(key); return v === undefined ? null : v; } catch (e) { return null; }
    }
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  },
  setItem(key, value) {
    if (this.usesDataModule) {
      try { sdk().data.setItem(key, String(value)); } catch (e) { console.warn('[CG] data.setItem failed', e); }
      return;
    }
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  },
};
